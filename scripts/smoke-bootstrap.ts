import { spawn } from 'bun';
import fs from 'node:fs';
import path from 'node:path';

const PB_IMAGE = process.env.SMOKE_PB_IMAGE ?? 'moonwitness-pocketbase-test:latest';

type ServiceName = 'api' | 'web';

interface ServiceInfo {
  name: ServiceName | 'pocketbase';
  url: string;
  pid?: number;
  status: number | 'unreachable';
  bodyContains?: string;
}

const root = process.cwd();
const outputPath = path.join(root, '.plan', '20261202-073946-allah-com-mvp', 'smoke-evidence.json');
const pbVersion = (await Bun.file(path.join(root, 'pocketbase', 'version.lock')).text()).trim();
const apiPort = Number(process.env.SMOKE_API_PORT ?? 18787);
const webPort = Number(process.env.SMOKE_WEB_PORT ?? 13000);
const pbPort = Number(process.env.SMOKE_PB_PORT ?? 18090);
const apiUrl = `http://127.0.0.1:${apiPort}/health`;
const webUrl = `http://127.0.0.1:${webPort}/`;
const pbUrl = `http://127.0.0.1:${pbPort}/api/health`;

const children: Array<ReturnType<typeof spawn>> = [];
const notes: string[] = [];

async function waitForHttp(url: string, expectedText: string | null, timeoutMs = 45_000): Promise<number> {
  const deadline = Date.now() + timeoutMs;
  let lastStatus: number | null = null;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(2000) });
      lastStatus = response.status;
      const text = await response.text();
      if (response.ok && (!expectedText || text.includes(expectedText))) return response.status;
    } catch {
      // Service may still be starting.
    }
    await Bun.sleep(500);
  }
  throw new Error(`timed out waiting for ${url}; last status ${lastStatus ?? 'unreachable'}`);
}

const processLogs: string[] = [];

function start(command: string[], env: Record<string, string | undefined>): ReturnType<typeof spawn> {
  const child = spawn(command, {
    cwd: root,
    env: { ...process.env, ...env },
    stdout: 'pipe',
    stderr: 'pipe',
  });
  const prefix = command[1]?.includes('next') ? 'web' : 'api';
  void (async () => {
    for await (const chunk of child.stdout) processLogs.push(`${prefix}: ${new TextDecoder().decode(chunk).trim()}`);
  })();
  void (async () => {
    for await (const chunk of child.stderr) processLogs.push(`${prefix}: ${new TextDecoder().decode(chunk).trim()}`);
  })();
  children.push(child);
  return child;
}

function stopChildren(): void {
  for (const child of children) {
    try {
      child.kill();
    } catch {
      // Already stopped.
    }
  }
  if (pocketBaseLive === 'container') runCommand(['docker', 'rm', '-f', pbContainer]);
}

function runCommand(command: string[]): { exitCode: number; stdout: string; stderr: string } {
  const result = Bun.spawnSync(command, { cwd: root, stdout: 'pipe', stderr: 'pipe' });
  return {
    exitCode: result.exitCode,
    stdout: new TextDecoder().decode(result.stdout),
    stderr: new TextDecoder().decode(result.stderr),
  };
}

const services: ServiceInfo[] = [];
let pocketBaseConfigStatus: 'present' | 'missing' = 'missing';
let pocketBaseLive: 'container' | 'not started' = 'not started';
const pbContainer = `allah-pb-smoke-${process.pid}`;

try {
  pocketBaseConfigStatus = fs.existsSync(path.join(root, 'pocketbase', 'Dockerfile')) &&
    fs.existsSync(path.join(root, 'pocketbase', 'pb_migrations')) &&
    /^\d+\.\d+\.\d+$/.test(pbVersion)
    ? 'present'
    : 'missing';

  const dockerInfo = runCommand(['docker', 'info', '--format', '{{.ServerVersion}}']);
  if (dockerInfo.exitCode !== 0) throw new Error(`Docker daemon unavailable: ${dockerInfo.stderr.trim()}`);
  runCommand(['docker', 'rm', '-f', pbContainer]);
  const pbRun = runCommand([
    'docker', 'run', '--rm', '-d', '--name', pbContainer, '-p', `${pbPort}:8090`, PB_IMAGE,
  ]);
  if (pbRun.exitCode !== 0) throw new Error(`PocketBase container failed to start: ${pbRun.stderr.trim()}`);
  pocketBaseLive = 'container';

  const api = start(['bun', 'apps/api/src/index.ts'], { PORT: String(apiPort) });
  const web = start([process.execPath, 'apps/web/node_modules/next/dist/bin/next', 'start', 'apps/web', '--port', String(webPort)], {});

  const apiStatus = await waitForHttp(apiUrl, '"service":"api"');
  const webStatus = await waitForHttp(webUrl, 'THE LIVING ATLAS', 90_000);
  const pbStatus = await waitForHttp(pbUrl, 'API is healthy');
  services.push({ name: 'api', url: apiUrl, pid: api.pid, status: apiStatus, bodyContains: '"service":"api"' });
  services.push({ name: 'web', url: webUrl, pid: web.pid, status: webStatus, bodyContains: 'THE LIVING ATLAS' });
  services.push({ name: 'pocketbase', url: pbUrl, status: pbStatus, bodyContains: 'API is healthy' });
  notes.push('Web was smoke-tested with the built production server to avoid the dev-mode webpack OOM observed in this environment.');
} catch (error) {
  notes.push(`smoke failure: ${error instanceof Error ? error.message : String(error)}`);
  notes.push(...processLogs.slice(-20));
  const output = {
    generatedAt: new Date().toISOString(),
    result: 'fail',
    pocketBase: { version: pbVersion, config: pocketBaseConfigStatus, liveProcess: pocketBaseLive },
    services,
    notes,
  };
  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(outputPath, `${JSON.stringify(output, null, 2)}\n`);
  console.error(JSON.stringify(output, null, 2));
  process.exitCode = 1;
} finally {
  stopChildren();
}

if (!process.exitCode) {
  const output = {
    generatedAt: new Date().toISOString(),
    result: 'pass',
    pocketBase: { version: pbVersion, config: pocketBaseConfigStatus, liveProcess: pocketBaseLive },
    services,
    notes,
  };
  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(outputPath, `${JSON.stringify(output, null, 2)}\n`);
  console.log(JSON.stringify(output, null, 2));
}
