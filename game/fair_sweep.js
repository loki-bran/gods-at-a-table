// Is the board fair between the seats, and can either deck ever run out early?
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

// The engine alternates unconditionally now, so the only way a seat could be asked for a card
// from an empty deck is one deck emptying before the other. Both queues are built from the same
// card list filtered by god, so they start equal and shrink one card at a time. Check both
// halves instead of trusting the comment: the decks really do start equal, and the plain rule
// really does never give one seat two moves in a row.
let unequal = 0, same = 0;
for(let seed=1; seed<=SEEDS; seed++){
  const st0 = e.init(seed, cards, "Zeus", { band: 8 });
  if(st0.queue.Zeus.length !== st0.queue.Hades.length) unequal++;
  let cur = st0, t = 0;
  while(!cur.over && t < 400){
    const n = cur.log.length;
    if(n >= 2 && cur.log[n-1].seat === cur.log[n-2].seat) same++;
    cur = e.move(cur, h(seed * 1009 + t) < 0.5 ? "left" : "right", cards, "sweep");
    t++;
  }
}
console.log("LOCKSTEP decks " + SEEDS + " unequal " + unequal
  + "  (0 = neither deck can empty while the other still holds cards)");
console.log("ALTERNATION runs " + SEEDS + " consecutiveSameSeat " + same
  + "  (0 = the plain rule never gives one seat two moves in a row)");
