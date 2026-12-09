// Does the record site's board check ever fire on real play?
// Run: node record_sweep.js
//
// test_terminator.js proves the corroboration guard bites on a doctored `over`. This file
// asks the other half: 6 rule variants x 200 seeds x both first seats = 2400 runs, every
// finished state built through record.row. If the guard is stricter than the engine, a real
// row is refused and the count below is not zero. The policy is arithmetic, not skill.
const e = require("./engine.js");
const cards = require("./cards.json");
const rec = require("./record.js");

// Four rules, not six: {band:8} and {band:8,passOver:true} (and the fillzero pair) produced
// 400/400 identical states with the flag on and off, so the pass entries were aliases.
const RULES = [
  { band: 8 },
  { band: 7 },
  { band: 9 },
  { band: 8, end: "fillzero" }
];
const SEEDS = 200;

let runs = 0, rows = 0, refused = 0, unfinished = 0;
const kinds = {};
const refusals = [];

RULES.forEach((rule, ri) => {
  ["Zeus", "Hades"].forEach(first => {
    for(let seed = 1; seed <= SEEDS; seed++){
      runs++;
      let cur = e.init(seed * 7919 + ri, cards, first, rule), t = 0;
      while(!cur.over && t < 60){
        cur = e.move(cur, ((seed * 31 + t * 17 + ri) % 2) ? "left" : "right", cards, "sweep");
        t++;
      }
      if(!cur.over){ unfinished++; continue; }
      try{
        const r = rec.row(cur, { seed });
        rows++;
        kinds[r.terminator_kind] = (kinds[r.terminator_kind] || 0) + 1;
      }catch(err){
        refused++;
        if(refusals.length < 3) refusals.push("rule " + ri + " seed " + seed + " first " + first + ": " + err.message);
      }
    }
  });
});

console.log("SWEEP runs " + runs + " rows " + rows + " unfinished " + unfinished
  + " refused " + refused);
console.log("SWEEP kinds " + JSON.stringify(kinds));
refusals.forEach(r => console.log("REFUSED " + r));
if(refused) throw new Error("the board check refused " + refused + " real rows");
if(rows + unfinished !== runs) throw new Error("rows + unfinished != runs");
