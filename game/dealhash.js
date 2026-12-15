/* The deal per index, hashed so "same deal" is measured instead of assumed.
   init() draws rng(seed) once and shuffles both decks before it reads first or rule,
   so a hash of queue.Zeus|queue.Hades must be invariant across chair and rule.
   Usage: node dealhash.js   -> 400 runs (2 chairs x 5 rules x 40 indices), 40 distinct
   deals, 0 mismatches, and the sha256 digest of the 40-line table. Exit 1 on any mismatch.
   The rule-shape check runs first: ownWin for {band:8,win:true} against {band:8} over the
   170 reachable seat-vectors, with a real win line as the control that prints a gap (28). */
const fs = require("fs"), crypto = require("crypto");
const path = require("path");
const here = __dirname;
const cards = JSON.parse(fs.readFileSync(path.join(here, "cards.json"), "utf8"));
const E = require(path.join(here, "engine.js"));

const WIN = { Zeus: { kind: "any", at: 9 }, Hades: { kind: "both", at: 8 } };
const RULES = {
  "band 8":  { band: 8 },
  "8+win":   { band: 8, win: WIN },
  "band 4":  { band: 4 },
  "band 5":  { band: 5 },
  "band 6":  { band: 6 }
};
const SEATS = ["Zeus", "Hades"];
const N = 40;

// seed_i = i*7919, the sequence every solver in this directory walks.
const id = q => crypto.createHash("sha256")
  .update(q.Zeus.join(",") + "|" + q.Hades.join(",")).digest("hex").slice(0, 12);

// A rule object in the wrong shape plays as band 8 and says nothing. Print that, so a
// config that cannot fail is not mistaken for a sixth rule.
// The queue cannot measure it: init() shuffles both decks before it reads rule, so a queue
// hash is rule-invariant and prints "same" for every rule. Compare the predicate the
// fall-through actually walks (ownWin), over every reachable meter vector (each meter odd,
// total 20), and run the same comparison on a line that really differs so it can print a gap.
const METER_VS = [];
for (let a = 1; a <= 9; a += 2) for (let b = 1; b <= 9; b += 2)
  for (let c = 1; c <= 9; c += 2) for (let d = 1; d <= 9; d += 2)
    if (a + b + c + d === 20) METER_VS.push({ people: a, food: b, faith: c, coin: d });
const agrees = rule => {
  let n = 0;
  for (const v of METER_VS) {
    const one = s => { const t = JSON.parse(JSON.stringify(s)); Object.assign(t.meters, v); return t; };
    const deg = one(E.init(7919, cards, "Zeus", rule)), base = one(E.init(7919, cards, "Zeus", { band: 8 }));
    for (const g of SEATS) if (E.ownWin(deg, g) !== E.ownWin(base, g)) n++;
  }
  return n;
};
const degGap = agrees({ band: 8, win: true });
const ctlGap = agrees({ band: 8, win: WIN });
const seats = SEATS.length * METER_VS.length;
if (!ctlGap) console.log("CONTROL DEAD: a real win line agrees with band 8 on every vector, so the deg count below means nothing");

const rows = {}; let runs = 0, diffs = 0;
for (const f of SEATS) for (const rn in RULES) for (let i = 1; i <= N; i++) {
  const v = id(E.init(i * 7919, cards, f, RULES[rn]).queue); runs++;
  if (rows[i] === undefined) rows[i] = v;
  else if (rows[i] !== v) { diffs++; console.log("DIFF", i, f, rn, rows[i], v); }
}
const table = []; for (let i = 1; i <= N; i++) table.push(i + " " + rows[i]);
const digest = crypto.createHash("sha256").update(table.join("\n")).digest("hex");

console.log("ownWin over " + seats + " seat-vectors (" + METER_VS.length + " reachable meter sets x 2 seats): {band:8,win:true} differs from {band:8} on", degGap, "| control {win Zeus any:9, Hades both:8} differs on", ctlGap);
console.log("chairs x rules x indices:", runs, "| distinct deals:", Object.keys(rows).length, "| mismatches:", diffs);
console.log("rows 1,2,3,40:", rows[1], rows[2], rows[3], rows[N]);
console.log("table digest (lines 'i hash', joined by \\n, no trailing newline):", digest);
process.exit(diffs ? 1 : 0);
