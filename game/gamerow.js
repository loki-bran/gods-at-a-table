#!/usr/bin/env node
// One finished board -> one JSON row, verbatim.
//   node gamerow.js [statefile]          (default: state/game-01.json)
// Replays the board's own committed log from the seed and the rule, refuses on any
// disagreement, refuses while the board is still open. Prints one line, nothing else.
// Two games in the 2026-12-23 block: state/game-01.json (G1) and state/g2.json (G2).
const fs = require("fs"), path = require("path");
const here = __dirname;
const e = require(path.join(here, "engine.js")), cards = require(path.join(here, "cards.json"));
const arg = process.argv.slice(2).find(a => !a.startsWith("--"));
const file = path.resolve(here, arg || "state/game-01.json");
const st = JSON.parse(fs.readFileSync(file, "utf8"));
const moves = Array.isArray(st.log) && st.log.length
  ? st.log
  : JSON.parse(fs.readFileSync(path.join(path.dirname(file), "moves.json"), "utf8"));

const init = JSON.parse(JSON.stringify(e.init(st.seed, cards, st.first, st.rule)));
const fin = e.replay(init, moves, cards);
if (fin.fp !== st.fp) throw new Error("replay fp " + fin.fp + " != committed " + st.fp);
if (!fin.over) throw new Error("board is still open at turn " + fin.turn);

const holders = {};
moves.forEach(m => { if (m.by) { const h = holders[m.by] || new Set(); h.add(m.seat); holders[m.by] = h; } });
const seats = {};
Object.keys(holders).forEach(k => {
  const s = [...holders[k]];
  if (s.length !== 1) throw new Error("player " + k + " moved both seats (" + s.join(",") + ")");
  seats[k] = s[0];
});

const end = (st.rule && st.rule.end) || "standard";
const row = {
  deal: "seed=" + st.seed + " first=" + st.first + " band=" + (st.rule && st.rule.band) + " end=" + end,
  moves: fin.turn,
  seats,
  winner: fin.over.winner || null,
  kind: fin.over.kind,
  score: fin.score,
  fp: fin.fp
};
console.log(JSON.stringify(row));
