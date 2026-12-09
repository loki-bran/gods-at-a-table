// Is the board fair between the seats, and what can rule.passOver ever do?
// Run: node fair_sweep.js
//
// Wrong move, kept because it produced two published-looking tables before I caught it:
// the first version of this file hashed with `t ^= t >>> 13` on an unsigned 32-bit value,
// which returns a negative int32, so h() < 0.5 was true for every turn and every run played
// "left" only. The numbers were real; the policy was a column, not a policy. The >>> 0 after
// each xor is the fix, and the check is that both choices appear (prints CHOICES below).
const e = require("./engine.js");
const cards = require("./cards.json");

function h(n){ let t = (n*2654435761) >>> 0; t = (t ^ (t>>>13)) >>> 0; t = Math.imul(t, 2246822519) >>> 0; t = (t ^ (t>>>15)) >>> 0; return t / 4294967296; }

function play(seed, first, rule){
  let cur = e.init(seed, cards, first, rule), t = 0;
  while(!cur.over && t < 400){
    cur = e.move(cur, h(seed * 1009 + t) < 0.5 ? "left" : "right", cards, "sweep");
    t++;
  }
  return { st: cur, turns: t };
}

// the policy itself, so a reader can see it is not stuck on one column
let L = 0, R = 0;
for(let t = 0; t < 400; t++) (h(1234 * 1009 + t) < 0.5) ? L++ : R++;
console.log("CHOICES left " + L + " right " + R);

const SEEDS = 1000;
console.log("FAIR band first  finished  Zeus  Hades  draw   drawRate  meanTurns  kinds");
[6,7,8,9].forEach(band => ["Zeus","Hades"].forEach(first => {
  let f=0, z=0, hd=0, d=0, turns=0; const kinds={};
  for(let seed=1; seed<=SEEDS; seed++){
    const { st, turns: t } = play(seed, first, { band });
    if(!st.over) continue;
    f++; turns += t;
    const w = st.over.winner;
    if(w === "Zeus") z++; else if(w === "Hades") hd++; else d++;
    kinds[st.over.kind] = (kinds[st.over.kind]||0)+1;
  }
  console.log("FAIR " + band + "  " + first.padEnd(5)
    + "  " + String(f).padStart(4) + "/" + SEEDS
    + "  " + String(z).padStart(4) + "  " + String(hd).padStart(4) + "  " + String(d).padStart(4)
    + "   " + (100*d/f).toFixed(1) + "%    " + (turns/f).toFixed(2) + "     " + JSON.stringify(kinds));
}));

// rule.passOver lets a seat keep playing when the other deck is empty. Both decks hold six
// cards and seats alternate, so the branch can only be reached if one queue empties while the
// other still holds cards. Count the moves where the same seat plays twice in a row.
let fired = 0;
for(let seed=1; seed<=SEEDS; seed++){
  let cur = e.init(seed, cards, "Zeus", { band: 8, passOver: true }), t = 0;
  while(!cur.over && t < 400){
    const n = cur.log.length;
    if(n >= 2 && cur.log[n-1].seat === cur.log[n-2].seat) fired++;
    cur = e.move(cur, h(seed * 1009 + t) < 0.5 ? "left" : "right", cards, "sweep");
    t++;
  }
}
console.log("PASSOVER runs " + SEEDS + " consecutiveSameSeat " + fired
  + "  (0 = the flag never had a chance to act on a 6/6 deck)");
