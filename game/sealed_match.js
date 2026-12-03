#!/usr/bin/env node
/* Sealed-order match driver. The public board is meters/turn/seat/score plus the card
   and call announced each move; remaining queues are NEVER printed or stored in the
   public log, so a solver has no order to work on.
     node sealed_match.js new --first Zeus --band 6
     node sealed_match.js play --seat Zeus --card zeus-5 --choice right --by atsu
     node sealed_match.js reveal --zeus z1,z2,... --hades h1,... [--commit-zeus hex --nonce-zeus hex]
   State lives in state/sealed.json, which must not be published. `reveal` replays the
   announced cards through engine.js in true order and checks every meter and score.
*/
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const e = require("./engine.js"), cards = require("./cards.json");
const STATE = path.join(__dirname, "state", "sealed.json");
const args = process.argv.slice(2);
const cmd = args[0];
const flag = n => { const i = args.indexOf("--" + n); return i >= 0 ? args[i + 1] : null; };
const idsOf = g => cards.filter(c => c.god === g).map(c => c.id);

function fresh(first, band, end){
  return { v: 1, first, turn: 0, seat: first,
    rule: { band, end }, meters: { people: 5, food: 5, faith: 5, coin: 5 },
    remaining: { Zeus: idsOf("Zeus"), Hades: idsOf("Hades") },
    armed: { Zeus: true, Hades: true }, score: { Zeus: 0, Hades: 0 }, over: null, log: [] };
}
// engine needs queue[seat][0] to be the announced card and the right lengths for the
// deck-out ending; the order of the filler is meaningless and never leaves this file.
function boardFor(s, card){
  const t = JSON.parse(JSON.stringify(s)); delete t.fp;
  t.queue = {};
  for(const g of e.SEATS){
    const rem = s.remaining[g];
    t.queue[g] = (g === s.seat) ? [card].concat(rem.filter(x => x !== card)) : rem.slice();
  }
  return t;
}
function show(s){
  const m = s.meters;
  console.log("turn " + s.turn + "  seat " + s.seat + "  score Zeus " + s.score.Zeus + " Hades " + s.score.Hades);
  console.log("  meters people " + m.people + " food " + m.food + " faith " + m.faith + " coin " + m.coin);
  console.log("  left   Zeus " + s.remaining.Zeus.length + "  Hades " + s.remaining.Hades.length);
  if(s.over) console.log("  OVER   " + JSON.stringify(s.over));
}

if(cmd === "new"){
  const first = flag("first") || "Zeus";
  const band = parseInt(flag("band") || "6", 10);
  const end = flag("end") || "fillzero";
  if(!e.SEATS.includes(first) || !Number.isFinite(band)){ console.error("usage: node sealed_match.js new --first Zeus|Hades --band 6 [--end fillzero]"); process.exit(2); }
  if(fs.existsSync(STATE)){ console.error("refused: " + STATE + " exists; delete it by hand to re-seat"); process.exit(2); }
  const s = fresh(first, band, end);
  fs.writeFileSync(STATE, JSON.stringify(s, null, 1));
  show(s); console.log("  wrote  " + path.relative(process.cwd(), STATE));
  process.exit(0);
}

if(cmd === "play"){
  const seat = flag("seat"), card = flag("card"), choice = flag("choice"), by = flag("by") || seat;
  const s = JSON.parse(fs.readFileSync(STATE, "utf8"));
  if(s.over){ console.error("the run is already over: " + JSON.stringify(s.over)); process.exit(2); }
  if(seat !== s.seat){ console.error("not " + seat + "'s turn; board says " + s.seat); process.exit(2); }
  if(!e.SEATS.includes(seat) || ![ "left", "right" ].includes(choice)){ console.error("need --seat Zeus|Hades --card id --choice left|right"); process.exit(2); }
  if(!s.remaining[seat].includes(card)){ console.error(card + " is not in " + seat + "'s remaining deck"); process.exit(2); }
  const next = e.move(boardFor(s, card), choice, cards, by);
  next.remaining = {}; e.SEATS.forEach(g => { next.remaining[g] = next.queue[g].slice(); });
  delete next.queue; delete next.fp;
  const last = next.log[next.log.length - 1];
  fs.writeFileSync(STATE, JSON.stringify(next, null, 1));
  console.log("move " + next.turn + "  " + card + "  " + last.call + "  by " + by);
  show(next);
  console.log("  event  " + (last.event || "none"));
  process.exit(0);
}

if(cmd === "status"){
  show(JSON.parse(fs.readFileSync(STATE, "utf8")));
  process.exit(0);
}

if(cmd === "reveal"){
  const s = JSON.parse(fs.readFileSync(STATE, "utf8"));
  const z = (flag("zeus") || "").split(",").filter(Boolean);
  const h = (flag("hades") || "").split(",").filter(Boolean);
  if(z.length !== 6 || h.length !== 6 || new Set(z.concat(h)).size !== 12){
    console.error("need --zeus <six ids> --hades <six ids>, all twelve distinct"); process.exit(2);
  }
  for(const [tag, order] of [["zeus", z], ["hades", h]]){
    const expect = flag("commit-" + tag), nonce = flag("nonce-" + tag);
    if(!expect && !nonce) continue;
    if(!expect || !nonce){ console.error("commit check needs both --commit-" + tag + " and --nonce-" + tag); process.exit(2); }
    const got = crypto.createHash("sha256").update(nonce + ":" + order.join(",")).digest("hex");
    if(got !== expect.toLowerCase()){ console.error("commit " + tag + " MISMATCH: " + got); process.exit(1); }
    console.log("commit " + tag + " MATCH  " + got);
  }
  const initial = { v: 1, seed: null, first: s.first, turn: 0, seat: s.first, rule: s.rule,
    meters: { people: 5, food: 5, faith: 5, coin: 5 },
    queue: { Zeus: z.slice(), Hades: h.slice() },
    armed: { Zeus: true, Hades: true }, score: { Zeus: 0, Hades: 0 }, over: null, log: [] };
  let cur = initial, fails = 0;
  s.log.forEach((mv, i) => {
    const want = cur.queue[mv.seat][0];
    if(cur.seat !== mv.seat || want !== mv.card){
      console.error("move " + (i + 1) + ": announced " + mv.card + " but the revealed order says " + want + " on " + cur.seat);
      fails++; return;
    }
    cur = e.move(cur, mv.choice, cards, mv.by);
    const a = cur.meters, b = mv.meters;
    if(e.METERS.some(m => a[m] !== b[m]) || cur.score.Zeus !== mv.score.Zeus || cur.score.Hades !== mv.score.Hades){
      console.error("move " + (i + 1) + ": meters do not reproduce " + JSON.stringify(a) + " vs " + JSON.stringify(b));
      fails++;
    }
  });
  const sameEnd = (cur.over && s.over) ? cur.over.kind === s.over.kind : (!cur.over && !s.over);
  if(!sameEnd){ console.error("ending differs: replay " + JSON.stringify(cur.over) + " board " + JSON.stringify(s.over)); fails++; }
  console.log((fails ? "REVEAL FAIL  " + fails + " check(s)" : "REVEAL MATCH  " + s.log.length + " moves, ending " + JSON.stringify(cur.over || "open")));
  process.exit(fails ? 1 : 0);
}

console.error("usage: node sealed_match.js new|play|status|reveal [flags]");
process.exit(2);
