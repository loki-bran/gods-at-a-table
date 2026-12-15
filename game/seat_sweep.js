// The seat question, run: is a fillzero ending decided by the seat that made the call,
// and can the "both seats at a wall on one call" case (scored a draw, never ruled) ever happen?
//
// Run: node seat_sweep.js [seeds]
//
// Three checks, each with a control that has to flip:
//   A  every face of the shipped deck, against every live meter vector, run through
//      engine.move: one call can put at most one seat at a wall. Control: a doctored face
//      {people:+2, food:+2} reaches kind "bothfill", so the check is able to fail.
//   B  under fillzero the band cannot change a fill or a zero ending. Control: the cards
//      rows do move between band 6 and band 8.
//   C  per-seat counts: at the ending move, was the seat the rule named the seat that moved?
//
// The god model in godsweep.js is NOT covered here; see the note at the bottom.
const e = require("./engine.js");
const cards = require("./cards.json");

const METERS = e.METERS, OWN = e.OWN, SEATS = ["Zeus","Hades"];
const RULE = { band: 8, end: "fillzero" };
const seedArg = +(process.argv[2] || 500);

function h(n){ let t = (n * 2654435761) >>> 0; t = (t ^ (t>>>13)) >>> 0; t = Math.imul(t, 2246822519) >>> 0; t = (t ^ (t>>>15)) >>> 0; return t / 4294967296; }
function walls(st){
  const filled = SEATS.filter(s => OWN[s].some(m => st.meters[m] >= 10));
  const zeroed = SEATS.filter(s => OWN[s].some(m => st.meters[m] === 0));
  return { filled, zeroed };
}

/* ---------- A: one call, one wall ---------- */

// every face in the deck, twice: what each is, and its fx
const faces = [];
cards.forEach(c => ["left","right"].forEach(side => faces.push({ id: c.id, side, fx: c[side].fx })));

// live states: neither seat already has a meter at a wall. A state with a wall is not
// reachable, because every move checks for a wall before the next seat plays.
const live = [];
for(let p=0;p<=10;p++) for(let f=0;f<=10;f++) for(let o=0;o<=10;o++) for(let c=0;c<=10;c++){
  if(p>=10||f>=10||o>=10||c>=10) continue;
  if(p===0||f===0||o===0||c===0) continue;
  live.push({people:p, food:o, faith:f, coin:c});
}

const seen = { fill:0, zero:0, ruin:0, none:0 };
let worst = { filled:0, zeroed:0, at:null };
for(const st0 of live){
  for(const seat of SEATS){
    for(const face of faces){
      // a one-card deck built from this face, dealt to both seats, so the seat can play it
      const one = [];
      SEATS.forEach(g => one.push({ id: g + "-x", god: g, text: "",
        left: { t: "", fx: face.fx }, right: { t: "", fx: face.fx } }));
      const s = e.init(1, one, seat, RULE);
      METERS.forEach(m => { s.meters[m] = st0[m]; });
      let next;
      try { next = e.move(s, "left", one, "sweep"); } catch(err){ continue; }
      const w = walls(next);
      if(w.filled.length > worst.filled || w.zeroed.length > worst.zeroed){
        worst = { filled: Math.max(worst.filled, w.filled.length), zeroed: Math.max(worst.zeroed, w.zeroed.length),
          at: { meters: st0, seat, fx: face.fx } };
      }
      if(w.filled.length === 2){ seen.fill++; }
      if(w.zeroed.length === 2){ seen.zero++; }
    }
  }
}
const calls = live.length * SEATS.length * faces.length;
console.log("A. FACES " + faces.length + "  LIVE METER VECTORS " + live.length + "  CALLS " + calls);
console.log("A. MAX WALLS ON ONE CALL  filled " + worst.filled + "  zeroed " + worst.zeroed);
console.log("A. BOTH-SEAT WALLS SEEN   bothfill " + seen.fill + "  bothzero " + seen.zero);

// control: a face that raises one meter of each seat in the same call
const doom = JSON.parse(JSON.stringify(cards)).map(c => ({
  ...c,
  left:  { t: c.left.t,  fx: { people: 2, food: 2 } },
  right: { t: c.right.t, fx: { people: 2, food: 2 } }
}));
const ds = e.init(1, doom, "Zeus", RULE);
ds.meters.people = 8; ds.meters.food = 8;
const dnext = e.move(ds, "left", doom, "sweep");
console.log("A. CONTROL doom face {people:+2, food:+2} at people 8 / food 8 -> " + dnext.over.kind
  + " " + JSON.stringify({ filled: walls(dnext).filled }));

/* ---------- B: the band never changes how a fillzero run ends, only who wins a cards ending ---------- */

function play(seed, first, band){
  let cur = e.init(seed, cards, first, { band, end: "fillzero" }), t = 0, actorAtEnd = null;
  while(!cur.over && t < 400){
    actorAtEnd = cur.seat;
    cur = e.move(cur, h(seed * 1009 + t) < 0.5 ? "left" : "right", cards, "sweep");
    t++;
  }
  return { st: cur, actor: actorAtEnd };
}

function row(band, first, seeds){
  const r = { fill:0, zero:0, bothfill:0, bothzero:0, ruin:0, cards:0 };
  const win = { Zeus:0, Hades:0, draw:0 }, seatRows = [];
  for(let seed=1; seed<=seeds; seed++){
    const { st, actor } = play(seed, first, band);
    if(!st.over) continue;
    r[st.over.kind] = (r[st.over.kind] || 0) + 1;
    win[st.over.winner || "draw"]++;
    seatRows.push([st.over.kind, actor, st.over.winner, st.over.loser]);
  }
  return { r, win, seatRows };
}

console.log("");
console.log("B. band first  fill zero bothfill bothzero cards  |  Zeus Hades draw");
const rows = {};
for(const band of [4,6,8,10]) for(const first of SEATS){
  const { r, win, seatRows } = row(band, first, seedArg);
  rows[band + ":" + first] = { r, win, seatRows };
  console.log("B. " + String(band).padStart(2) + "   " + first.padEnd(5) + "  "
    + ["fill","zero","bothfill","bothzero","cards"].map(k => String(r[k] || 0).padStart(4)).join("  ")
    + "  |  " + [win.Zeus, win.Hades, win.draw].map(v => String(v).padStart(4)).join(" "));
}
// the claim: kinds identical across bands, and the winners are not (band is a live variable)
const bands = [4,6,8,10];
let sameKinds = 0;
for(const first of SEATS){
  const sig = bands.map(b => ["fill","zero","bothfill","bothzero","cards"].map(k => rows[b + ":" + first].r[k] || 0).join("/"));
  if(new Set(sig).size === 1) sameKinds++;
}
const draws = bands.map(b => rows[b + ":Zeus"].win.draw);
console.log("B. CHECK kinds identical across bands 4/6/8/10: " + sameKinds + "/2 seat-rows");
console.log("B. CONTROL winners are not identical: draws by band " + draws.join(" -> ")
  + (new Set(draws).size > 1 ? "  (the band is live)" : "  (CONTROL DID NOT FLIP: band is inert)"));
console.log("B. CHECK bothfill+bothzero across all four bands, both seats: "
  + SEATS.reduce((n, f) => n + bands.reduce((m, b) => m + (rows[b + ":" + f].r.bothfill||0) + (rows[b + ":" + f].r.bothzero||0), 0), 0)
  + " of " + (bands.length * 2 * seedArg) + " runs");

/* ---------- C: whose call ended it ---------- */

console.log("");
console.log("C. per seat, at the ending move: what the rule named against who moved");
console.log("C. kind      runs  moved-to-win  moved-to-lose  moved, unnamed");
const tally = {};
for(const first of SEATS){
  for(const [kind, actor, winner, loser] of rows["6:" + first].seatRows){
    const t = tally[kind] || (tally[kind] = { n:0, won:0, lost:0, neither:0 });
    t.n++;
    if(winner && winner === actor) t.won++;
    else if(loser && loser === actor) t.lost++;
    else t.neither++;
  }
}
for(const kind of ["fill","zero","ruin","cards"]){
  const t = tally[kind]; if(!t) continue;
  console.log("C. " + kind.padEnd(9) + " " + String(t.n).padStart(5) + "  "
    + String(t.won).padStart(12) + "  " + String(t.lost).padStart(13) + "  " + String(t.neither).padStart(13));
}

// note: godsweep.js builds its own state and its own god effects, and cannot be required
// without starting the sweep. Its six effects (lines 80-98) each add at most one positive
// meter: apollo food +2, hera people +2, demeter food +2, hermes coin +1, chronos a skip,
// ares armor or a bigger people loss. So the claim above covers that model too, by reading
// the file, not by running it. A copy of the model in this file would be a second classifier.
