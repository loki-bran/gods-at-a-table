#!/usr/bin/env node
// One finished board -> one JSON row, verbatim. Reads state/game-01.json and state/moves.json
// from the directory given (default: this directory), replays the moves from the seed and the
// rule, and refuses on any disagreement. Prints one line, nothing else.
//   node gamerow.js [dir]
const fs = require("fs"), path = require("path");
const dir = process.argv[2] || ".";
const e = require(path.resolve(dir, "engine.js")), cards = require(path.resolve(dir, "cards.json"));
const st = JSON.parse(fs.readFileSync(path.resolve(dir, "state/game-01.json"), "utf8"));
const moves = JSON.parse(fs.readFileSync(path.resolve(dir, "state/moves.json"), "utf8"));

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
