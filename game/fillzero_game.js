#!/usr/bin/env node
/* fillzero_game.js -- the base deck played under rule.end === "fillzero", through
   engine.move itself (not the sweep's private step). If this prints Zeus 21 /
   Hades 19 / draw 0 over the same 40 control openings (seeds 1..40 times 7919) that
   godsweep.js --control --end fillzero prints, then the rule that killed the draw is
   in the engine the live game actually uses, and two separate code paths agree on it.

     node fillzero_game.js            must print Zeus 21 / Hades 19 / draw 0
     node fillzero_game.js --band 8   any band; fillzero ignores band for the ending

   The control sweep is the published record; this file is the engine's copy. A
   disagreement here is the whole point of running it: the engine would be ending
   games differently from the table everyone is quoting. Exit 1 on any mismatch. */
const e = require("./engine.js");
const CARDS = require("./cards.json");

const args = process.argv.slice(2);
const flag = n => { const i = args.indexOf("--" + n); return i >= 0 ? args[i + 1] : null; };
const BAND = +(flag("band") || 6);
const SEEDS = +(flag("seeds") || 40);
const RULE = { band: BAND, end: "fillzero" };

// Same evaluation as godsweep.js's ab: a wall hit dominates the score margin, a
// dual wall hit is a draw, and an empty deck falls back on the score.
function value(st){
  if(!st.over) throw new Error("value() on a live state");
  const k = st.over.kind;
  if(k === "fill" || k === "zero" || k === "ruin")
    return (st.over.loser === "Zeus" ? -1000 : 1000) + st.score.Zeus - st.score.Hades;
  if(k === "bothfill" || k === "bothzero") return 0;
  return st.score.Zeus - st.score.Hades; // cards: higher score wins, equal draws
}

function ab(st, alpha, beta){
  if(st.over) return value(st);
  const zeus = st.seat === "Zeus";
  let v = zeus ? -Infinity : Infinity;
  for(const ch of ["left", "right"]){
    const cv = ab(e.move(st, ch, CARDS), alpha, beta);
    if(zeus){ if(cv > v) v = cv; if(v > alpha) alpha = v; }
    else    { if(cv < v) v = cv; if(v < beta)  beta = v;  }
    if(alpha >= beta) break;
  }
  return v;
}

const tally = { Z: 0, H: 0, D: 0 };
const kinds = {};
let turns = 0;
for(let seed = 1; seed <= SEEDS; seed++){
  let cur = e.init(seed * 7919, CARDS, "Zeus", RULE);
  while(!cur.over){
    const zeus = cur.seat === "Zeus";
    let best = null, bestV = zeus ? -Infinity : Infinity;
    for(const ch of ["left", "right"]){
      const child = e.move(cur, ch, CARDS);
      const v = ab(child, -Infinity, Infinity);
      if(zeus ? v >= bestV : v <= bestV){ bestV = v; best = child; }
    }
    cur = best;
  }
  tally[cur.over.winner === "Zeus" ? "Z" : cur.over.winner === "Hades" ? "H" : "D"]++;
  kinds[cur.over.kind] = (kinds[cur.over.kind] || 0) + 1;
  turns += cur.turn;
}

const mean = (turns / SEEDS).toFixed(2);
console.log("engine, base deck, end fillzero, band " + BAND + ", " + SEEDS + " openings");
console.log("  Zeus " + tally.Z + " / Hades " + tally.H + " / draw " + tally.D + "   mean " + mean + " turns");
console.log("  endings " + Object.keys(kinds).sort().map(k => k + " " + kinds[k]).join(" / "));
const want = SEEDS === 40;
const ok = tally.Z === 21 && tally.H === 19 && tally.D === 0;
console.log("  sweep control row: Zeus 21 / Hades 19 / draw 0 -- " + (!want ? "not the 40 row" : ok ? "MATCH" : "MISMATCH"));
process.exit(want && !ok ? 1 : 0);