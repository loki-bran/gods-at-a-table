#!/usr/bin/env node
// Fill every remaining leg of a board with `left`, BY AGREEMENT, not as played calls.
// Used once, on the 2026-12-23 block after both solvers read every remaining line 0-0,
// and both players agreed the completed rows were the deliverable. The fills are labelled
// in MATCH-2026-12-23.md; the state keeps no extra field, because a field on the state
// or the log would move the fingerprint the row is committing.
//   node fill.js state/game-01.json --write [--moves state/moves.json]
// Without --write it prints the legs and the final fp and touches nothing.
const fs = require("fs"), path = require("path");
const here = __dirname;
const e = require(path.join(here, "engine.js")), cards = require(path.join(here, "cards.json"));
const args = process.argv.slice(2);
const flag = n => { const i = args.indexOf("--" + n); return i >= 0 ? args[i + 1] : null; };
const write = args.includes("--write");
const movesPath = flag("moves");
const file = path.resolve(here, args.find(a => !a.startsWith("--") && a !== movesPath && a !== "write") || "state/game-01.json");
const st = JSON.parse(fs.readFileSync(file, "utf8"));
if (st.log.length !== st.turn) throw new Error("state log has " + st.log.length + " moves, turn says " + st.turn);

const init = JSON.parse(JSON.stringify(e.init(st.seed, cards, st.first, st.rule)));
let cur = e.replay(init, st.log, cards);
if (cur.fp !== st.fp) throw new Error("replay fp " + cur.fp + " != committed " + st.fp);
if (cur.over) throw new Error("board is already finished");

const holders = {};
st.log.forEach(m => { if (m.by) { const h = holders[m.by] || new Set(); h.add(m.seat); holders[m.by] = h; } });
const seatOf = {};
Object.keys(holders).forEach(k => { const s = [...holders[k]]; if (s.length !== 1) throw new Error("player " + k + " moved both seats"); seatOf[s[0]] = k; });
if (!seatOf.Zeus || !seatOf.Hades) throw new Error("both seats must appear in the log before filling");

const legs = [];
while (!cur.over) {
  const g = cur.seat, card = e.currentCard(cur, cards).id;
  cur = e.move(cur, "left", cards, seatOf[g]);
  legs.push({ n: cur.turn, seat: g, by: seatOf[g], card: card, choice: "left", fp: cur.fp, event: cur.log[cur.log.length - 1].event });
  console.log("fill " + cur.turn + "  " + g + " " + card + " left  by " + seatOf[g] + "  fp " + cur.fp + (cur.over ? "  OVER " + cur.over.kind : ""));
}
console.log("final   " + cur.fp + "  kind " + cur.over.kind + "  score " + cur.score.Zeus + "-" + cur.score.Hades);

if (write) {
  fs.writeFileSync(file, JSON.stringify(cur, null, 1));
  if (movesPath) {
    const mp = path.resolve(here, movesPath);
    const log = JSON.parse(fs.readFileSync(mp, "utf8"));
    if (log.length !== st.turn) throw new Error("moves ledger has " + log.length + " moves, state turn " + st.turn);
    legs.forEach(l => log.push({ n: l.n, seat: l.seat, by: l.by, choice: l.choice, card: l.card, event: l.event,
      note: "FILL by agreement (MATCH 2026-12-23): remaining leg left, not a played call; fp " + l.fp }));
    fs.writeFileSync(mp, JSON.stringify(log, null, 1));
    console.log("wrote   " + movesPath + " (" + log.length + " entries)");
  }
  console.log("wrote   " + path.relative(here, file));
}
