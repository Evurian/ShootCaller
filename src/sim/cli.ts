import { TEMPLATES } from '../data/templates';
import { simulateAll } from './simulate';
import { coverage, validateTemplates } from './validate';

const validateOnly = process.argv.includes('--validate-only');

console.log('Template validation');
console.log('-------------------');
let failed = false;
for (const report of validateTemplates(TEMPLATES)) {
  const status = report.issues.length === 0 ? 'ok  ' : 'FAIL';
  console.log(`${status} ${report.id.padEnd(26)} A best in ${(report.shareA * 100).toFixed(0).padStart(3)}% of ${report.samples} states`);
  for (const issue of report.issues) {
    failed = true;
    console.log(`       - ${issue}`);
  }
}

const cov = coverage(TEMPLATES);
console.log(`\nCoverage: phases ${JSON.stringify(cov.phases)}, skills ${JSON.stringify(cov.skills)}`);

if (!validateOnly) {
  console.log('\nBalance simulation (2000 matches per policy)');
  console.log('--------------------------------------------');
  for (const r of simulateAll(TEMPLATES)) {
    console.log(
      `${r.policy.padEnd(11)} win ${(r.winRate * 100).toFixed(1).padStart(5)}%  avg score ${r.avgScore.toFixed(0).padStart(5)}  decisions ${r.avgDecisions.toFixed(1)}`,
    );
  }
}

process.exit(failed ? 1 : 0);
