// One place where a finished run becomes a row.
//
// A row's terminator is derived from state.over and nothing else:
//   terminator_seen = !!over, terminator_kind = over.kind, deck-out = "cards".
// If a caller ever produces a finished state with no `over` (both decks empty and the
// end-of-deck branch skipped, say), the row cannot be built honestly, so this throws
// HERE, where the row is built. The point is that no second completion boolean (a
// queue-length test, a "decks ran out" marker) can be quietly added beside `over` and
// disagree with it: a test that checks the same flag the code sets proves nothing.
const e = require("./engine.js");

const KINDS = ["fill", "bothfill", "zero", "bothzero", "ruin", "cards"];

function cardsLeft(st){
  return e.SEATS.some(s => (st.queue[s] || []).length > 0);
}

function terminator(st){
  if(!st.over){
    if(!cardsLeft(st)){
      throw new Error("record without terminator: both queues empty, over null");
    }
    throw new Error("record without terminator: run still open, cards still in a queue");
  }
  if(KINDS.indexOf(st.over.kind) < 0){
    throw new Error("unknown terminator kind: " + st.over.kind);
  }
  return {
    terminator_seen: !!st.over,
    terminator_kind: st.over.kind,
    terminator_loser: st.over.loser === undefined ? null : st.over.loser,
    terminator_winner: st.over.winner === undefined ? null : st.over.winner
  };
}

// row(state, extra) -> plain row object. `extra` rides along unchanged.
function row(st, extra){
  const base = { seed: st.seed, turns: st.turn, score: Object.assign({}, st.score) };
  return Object.assign(base, extra || {}, terminator(st));
}

module.exports = { row: row, terminator: terminator, cardsLeft: cardsLeft, KINDS: KINDS };
