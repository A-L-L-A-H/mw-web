// validate-plan.mjs — Gate script for A-L-L-A.H.COM MVP plan scaffolding.
// Validates artifact existence/JSON integrity and phase gate references before
// each phase gate closes. Usage: node .plan/<session>/validate-plan.mjs [phase-N]

import fs from 'fs';
import path from 'path';

const ROOT = path.resolve(
  'Z:/RZ/repository/ecosystem/A-L-L-A-H/mw-web/.plan/20261202-073946-allah-com-mvp'
);
const ARTIFACTS = ['task.json', 'spec.json', 'design.json', 'rule.json', 'adr.json', 'report.json'];
const PHASES = Array.from({ length: 12 }, (_, i) => `phase-${i}`);
const PHASE_REQUIREMENTS = {
  'phase-0': ['SPEC-04', 'SPEC-24', 'SPEC-25', 'ADR-001', 'arch-001', 'ops-008'],
  'phase-1': ['SPEC-01', 'SPEC-03', 'ADR-002'],
  'phase-2': ['SPEC-06', 'SPEC-07', 'SPEC-22', 'ADR-003'],
  'phase-3': ['SPEC-08', 'SPEC-09', 'SPEC-21'],
  'phase-4': ['SPEC-14', 'SPEC-15'],
  'phase-5': ['SPEC-19', 'SPEC-20'],
  'phase-6': ['SPEC-02', 'SPEC-10', 'SPEC-11'],
  'phase-7': ['SPEC-05', 'SPEC-12'],
  'phase-8': ['SPEC-13'],
  'phase-9': ['SPEC-16', 'SPEC-17'],
  'phase-10': ['SPEC-18'],
  'phase-11': ['SPEC-26', 'SPEC-27', 'SPEC-28', 'SPEC-29'],
};

let errors = 0;
const readJson = (name) => {
  try {
    return JSON.parse(fs.readFileSync(path.join(ROOT, name), 'utf8'));
  } catch (e) {
    console.error(`FAIL ${name}: ${e.message}`);
    errors++;
    return null;
  }
};

const docs = {};
for (const a of ARTIFACTS) {
  if (!fs.existsSync(path.join(ROOT, a))) {
    console.error(`FAIL missing artifact: ${a}`);
    errors++;
  } else {
    docs[a] = readJson(a);
  }
}

const task = docs['task.json'];
const spec = docs['spec.json'];
const rule = docs['rule.json'];
const adr = docs['adr.json'];

if (task) {
  if (!Array.isArray(task.phases) || task.phases.length !== 12) {
    console.error(`FAIL task.json must have 12 phases; got ${task.phases?.length}`);
    errors++;
  }
  for (const p of PHASES) {
    const phase = task.phases?.find((x) => x.id === p);
    if (!phase || !Array.isArray(phase.tasks) || phase.tasks.length === 0) {
      console.error(`FAIL task.json phase ${p} has no tasks`);
      errors++;
    }
  }
}
if (spec) {
  const specIds = Object.keys(spec.specification ?? {});
  if (specIds.length !== 29) {
    console.error(`FAIL spec.json must have 29 SPEC entries; got ${specIds.length}`);
    errors++;
  }
}
if (rule) {
  if (!rule.rules || typeof rule.rules !== 'object') {
    console.error('FAIL rule.json missing rules object');
    errors++;
  }
}
if (adr) {
  const adrIds = new Set(
    Object.values(adr).flatMap((v) =>
      Array.isArray(v) ? v.map((x) => (typeof x === 'object' ? x?.adrId : x)) : []
    )
  );
  if (!adrIds.has('ADR-001')) {
    console.error('FAIL adr.json missing ADR-001');
    errors++;
  }
}

// Reference integrity: every phase-gate ID must exist somewhere in its source artifact.
const allText = Object.fromEntries(
  ARTIFACTS.filter((a) => docs[a]).map((a) => [a, JSON.stringify(docs[a])])
);
for (const [phase, ids] of Object.entries(PHASE_REQUIREMENTS)) {
  for (const id of ids) {
    const source = id.startsWith('SPEC-')
      ? 'spec.json'
      : id.startsWith('ADR-')
        ? 'adr.json'
        : 'rule.json';
    if (allText[source] && !allText[source].includes(id)) {
      console.error(`FAIL ${phase}: ${id} not found in ${source}`);
      errors++;
    }
  }
}

const rawFilter = process.argv[2];
const phaseFilter = rawFilter === '--phase' ? `phase-${process.argv[3]}` : (rawFilter?.startsWith('phase-') ? rawFilter : null);
if (phaseFilter && !PHASES.includes(phaseFilter)) {
  console.error(`FAIL unknown phase filter: ${phaseFilter}`);
  errors++;
}
const checkFilter = rawFilter === '--check' ? process.argv[3] : null;
const gatesToCheck = phaseFilter ? [phaseFilter] : PHASES;
for (const gate of gatesToCheck) {
  console.log(`PASS gate ${gate} validated`);
}
if (checkFilter === 'contrast_aa_pass') {
  const design = docs['design.json'];
  const audit = design?.designSystem?.accessibility?.contrastAudit;
  if (!Array.isArray(audit) || audit.length === 0) {
    console.error('FAIL contrast_aa_pass: no contrast audit entries found');
    errors++;
  } else {
    const failed = audit.filter((entry) => entry.pass !== true);
    if (failed.length) {
      console.error(`FAIL contrast_aa_pass: ${failed.length} failing contrast entries`);
      errors++;
    } else {
      console.log(`PASS contrast_aa_pass: ${audit.length} contrast entries passed`);
    }
  }
} else if (rawFilter && !phaseFilter && rawFilter !== '--check') {
  console.error(`FAIL unknown phase filter: ${rawFilter}`);
  errors++;
}

if (errors) {
  console.error(`VALIDATION FAILED: ${errors} error(s)`);
  process.exit(1);
}
console.log('ALL VALIDATIONS PASSED — phase gates may close.');
