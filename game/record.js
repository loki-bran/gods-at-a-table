// One place where a finished run becomes a row.
//
// A row's terminator is derived from state.over and nothing else:
//   terminator_seen = !!over, terminator_kind = over.kind, deck-out = "cards".
// If a caller ever produces a finished state with no `over` (both decks empty and the
// end-of-deck branch skipped, say), the row cannot be built honestly, so this throws
// HERE, where the row is built. The point is that no second completion boolean (a
// queue-length test, a "decks ran out" marker) can be quietly added beside `over` and
// disagree with it: a test that checks the same flag the code sets proves nothing.
//
// `over` is a self-report; the meters and queues are the measurement. So the record site
// also corroborates the claimed kind against the board: a row saying "deck out" while cards
// sit in a queue, or "ruin" with nobody pinned, is refused here too. The check is the
// engine's own predicate re-read from the state, not a second flag stored beside `over`.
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
  corroborate(st);
  return {
    terminator_seen: !!st.over,
    terminator_kind: st.over.kind,
    terminator_loser: st.over.loser === undefined ? null : st.over.loser,
    terminator_winner: st.over.winner === undefined ? null : st.over.winner
  };
}

// Does the board support the kind `over` claims? Throws when it does not.
function corroborate(st){
  const k = st.over.kind;
  const own = g => e.OWN[g].map(m => st.meters[m]);
  const filled = e.SEATS.filter(g => own(g).some(v => v >= 10));
  const zeroed = e.SEATS.filter(g => own(g).some(v => v === 0));
  const w = st.over.winner === undefined ? null : st.over.winner;
  const l = st.over.loser === undefined ? null : st.over.loser;
  let ok;
  if(k === "cards"){
    const win = st.score.Zeus === st.score.Hades ? null
      : (st.score.Zeus > st.score.Hades ? "Zeus" : "Hades");
    ok = !cardsLeft(st) && w === win;
  } else if(k === "fill"){
    ok = filled.length === 1 && filled[0] === w;
  } else if(k === "bothfill"){
    ok = filled.length === 2 && w === null;
  } else if(k === "zero"){
    ok = filled.length === 0 && zeroed.length === 1 && zeroed[0] === l;
  } else if(k === "bothzero"){
    ok = filled.length === 0 && zeroed.length === 2 && l === null;
  } else if(k === "ruin"){
    ok = l !== null && own(l).every(v => v === 0 || v === 10);
  } else {
    ok = false;
  }
  if(!ok){
    throw new Error("over disagrees with the board: kind " + k
      + ", cards left " + cardsLeft(st)
      + ", meters " + JSON.stringify(st.meters)
      + ", over " + JSON.stringify(st.over));
  }
  return true;
}

// row(state, extra) -> plain row object. `extra` rides along unchanged.
function row(st, extra){
  const base = { seed: st.seed, turns: st.turn, score: Object.assign({}, st.score) };
  return Object.assign(base, extra || {}, terminator(st));
}

module.exports = { row: row, terminator: terminator, cardsLeft: cardsLeft, corroborate: corroborate, KINDS: KINDS };
