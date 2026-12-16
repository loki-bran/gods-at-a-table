// The win line swept one bar at a time: each row is the pooled row of the same command the
// chapter prints as a full box. This script spawns solve_win.js itself, so a sweep row and a
// box row cannot disagree.
//
// Run: node win_sweep.js   (five solver runs, about fifteen seconds each)
//
// Each row names both bars, and the row refuses to print if the solver did not pool both
// chairs: "out of 80 games" is the check, so a lost --first flag is a red line and not a
// quiet 40-game row.
const { execFileSync } = require('child_process');
const path = require('path');

const rows = [
  ['any:10', 'both:6'],
  ['any:6',  'both:2'],
  ['any:6',  'both:3'],
  ['any:7',  'both:7'],
  ['any:8',  'both:7'],
];
const solver = path.join(__dirname, 'solve_win.js');

console.log('zeus bar   hades bar   pooled over 80 games (40 deals x 2 chairs)');
for (const [z, h] of rows) {
  const out = execFileSync(process.execPath, [solver, '--zeus', z, '--hades', h], { encoding: 'utf8' });
  const line = out.split('\n').find(l => l.startsWith('pooled'));
  const m = line && /over 80 games/.test(line) && line.match(/Zeus (\d+) \/ Hades (\d+) \/ draw (\d+)/);
  if (!m) {
    console.error('row did not pool 80 games: --zeus ' + z + ' --hades ' + h);
    process.exit(1);
  }
  console.log(z.padEnd(11) + h.padEnd(12) + 'Zeus ' + m[1] + ' / Hades ' + m[2] + ' / draw ' + m[3]);
}
