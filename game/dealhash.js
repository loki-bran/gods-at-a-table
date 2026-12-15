/* The deal per index, hashed so "same deal" is measured instead of assumed.
   init() draws rng(seed) once and shuffles both decks before it reads first or rule,
   so a hash of queue.Zeus|queue.Hades must be invariant across chair and rule.
   Usage: node dealhash.js   -> 400 runs (2 chairs x 5 rules x 40 indices), 40 distinct
   deals, 0 mismatches, and the sha256 digest of the 40-line table. Exit 1 on any mismatch.
   The rule-shape check runs first. engine.js now refuses a rule in the wrong shape by name
   (checkRule, called from init); the four silent cases below are the ones it used to play as
   band 8, and the gap over the 170 reachable seat-vectors is kept so the refusal has something
   to have been refused, with a real win line as the control that prints a gap (28). */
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

// A rule object in the wrong shape used to play as band 8 and say nothing, so a config that
// cannot fail could be mistaken for a sixth rule. Atsu named it: ownWin read rule.win[seat]
// and anything else fell through, silently, to the band. init() now refuses it (checkRule).
// Two prints below: the refusals, and the gap the old fall-through had.
// The queue cannot measure either: init() shuffles both decks before it reads rule, so a queue
// hash is rule-invariant and prints "same" for every rule. Compare the predicate (ownWin) over
// every reachable meter vector (each meter odd, total 20), with a line that really differs as
// the control, so the comparison can print a gap instead of agreeing with everything.
const METER_VS = [];
for (let a = 1; a <= 9; a += 2) for (let b = 1; b <= 9; b += 2)
  for (let c = 1; c <= 9; c += 2) for (let d = 1; d <= 9; d += 2)
    if (a + b + c + d === 20) METER_VS.push({ people: a, food: b, faith: c, coin: d });
const agrees = rule => {
  let n = 0;
  for (const v of METER_VS) {
    // init() gets a well-formed rule and the state's rule is overwritten, because the point is
    // what the old predicate did with a malformed one, not what init does with it now.
    const one = (st, r) => { const t = JSON.parse(JSON.stringify(st)); Object.assign(t.meters, v); t.rule = r; return t; };
    const good = E.init(7919, cards, "Zeus", { band: 8 });
    const deg = one(good, rule), base = one(good, { band: 8 });
    for (const g of SEATS) if (E.ownWin(deg, g) !== E.ownWin(base, g)) n++;
  }
  return n;
};
const degGap = agrees({ band: 8, win: true });
const ctlGap = agrees({ band: 8, win: WIN });
const seats = SEATS.length * METER_VS.length;
if (!ctlGap) console.log("CONTROL DEAD: a real win line agrees with band 8 on every vector, so the deg count below means nothing");

// The engine's refusal, by name. Each of these used to play as band 8 without a word.
const BAD = {
  "{band:8,win:true}": { band: 8, win: true },
  'kind:"all"': { band: 8, win: { Zeus: { kind: "all", at: 9 } } },
  "win.Hera": { band: 8, win: { Hera: { kind: "any", at: 9 } } },
  "no at": { band: 8, win: { Zeus: { kind: "any" } } },
  "band:11": { band: 11 }
};
let unreported = 0;
for (const k in BAD) {
  let said = null;
  try { E.init(7919, cards, "Zeus", BAD[k]); } catch (e) { said = e.message; }
  console.log("refuses " + k.padEnd(20) + (said === null ? "NO -- played on" : said));
  if (said === null) unreported++;
}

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
process.exit(diffs || unreported ? 1 : 0);
