#!/usr/bin/env bun
import fs from 'node:fs';
import path from 'node:path';

interface EnvValidationResult {
  command: 'validate-env';
  required: Record<string, { present: boolean; value?: string }>;
  optional: Record<string, { present: boolean; value?: string }>;
  errors: string[];
  warnings: string[];
}

const requiredEnv = [
  'POCKETBASE_ENDPOINT',
  'POCKETBASE_ADMIN_TOKEN',
  'BETTER_AUTH_SECRET',
  'BETTER_AUTH_URL',
];

const optionalEnv = [
  'POCKETBASE_ADMIN_EMAIL',
  'POCKETBASE_ADMIN_PASSWORD',
  'POCKETBASE_ENCRYPTION_KEY',
  'NEXT_PUBLIC_API_URL',
  'NEXT_PUBLIC_POCKETBASE_URL',
  'DATABASE_URL',
  'SMTP_HOST',
  'SMTP_PORT',
  'SMTP_USER',
  'SMTP_PASSWORD',
  'SMTP_FROM',
];

function checkSecretStrength(name: string, value: string): string | null {
  if (value.length < 32) {
    return `${name} should be at least 32 characters for production use`;
  }
  if (value === 'dev-secret-change-in-production' || value === 'dev-encryption-key-change-in-production') {
    return `${name} is using a development default; must be changed for production`;
  }
  return null;
}

async function main() {
  // Load .env file if it exists
  const envPath = path.join(process.cwd(), '.env');
  const envExamplePath = path.join(process.cwd(), '.env.example');

  if (fs.existsSync(envPath)) {
    const envContent = fs.readFileSync(envPath, 'utf-8');
    for (const line of envContent.split('\n')) {
      const trimmed = line.trim();
      if (trimmed && !trimmed.startsWith('#')) {
        const [key, ...valueParts] = trimmed.split('=');
        if (key && !process.env[key]) {
          process.env[key] = valueParts.join('=');
        }
      }
    }
  }

  const result: EnvValidationResult = {
    command: 'validate-env',
    required: {},
    optional: {},
    errors: [],
    warnings: [],
  };

  // Check required
  for (const key of requiredEnv) {
    const value = process.env[key];
    const present = !!value;
    result.required[key] = { present, value: present ? '***' : undefined };
    if (!present) {
      result.errors.push(`Missing required environment variable: ${key}`);
    } else {
      const warning = checkSecretStrength(key, value);
      if (warning) result.warnings.push(warning);
    }
  }

  // Check optional
  for (const key of optionalEnv) {
    const value = process.env[key];
    const present = !!value;
    result.optional[key] = { present, value: present ? '***' : undefined };
    if (present) {
      const warning = checkSecretStrength(key, value);
      if (warning) result.warnings.push(warning);
    }
  }

  // Check .env.example exists
  if (!fs.existsSync(envExamplePath)) {
    result.warnings.push('.env.example not found; consider creating one for documentation');
  }

  console.log(JSON.stringify(result, null, 2));

  if (result.errors.length > 0) {
    process.exit(1);
  }
}

main().catch((error) => {
  console.error('Env validation failed:', error);
  process.exit(1);
});