// Hidden-order test (Atsu, 2026-12-03): does hiding the opponent's remaining queue order
// kill the solver, or does the same seat still win under every hidden order?
//
// At the opening, Zeus to move. Zeus knows its own 6 cards; Hades's 6 are a known
// multiset in an unknown order -> 720 permutations. For each permutation, full-info
// minimax to the end (V = Zeus - Hades). Then the range across the 720:
//   vmin > 0        -> Zeus wins under every hidden Hades order -> solver still decides it
//   vmin < 0 < vmax -> the actual Hades order decides -> hidden order gives a real game
//   vmax < 0        -> Hades wins under every order
// Same test at every turn of a random-play line, for whatever seat is to move.
const e = require('./engine.js'), cards = require('./cards.json');
const BAND = 6, END = 'fillzero';

function permute(a){
  if(a.length <= 1) return [a.slice()];
  const out = [];
  for(let i = 0; i < a.length; i++)
    for(const p of permute(a.slice(0, i).concat(a.slice(i + 1)))) out.push([a[i]].concat(p));
  return out;
}
function terminalValue(over, score){
  const diff = score.Zeus - score.Hades;
  if(over.kind === 'fill')  return over.winner === 'Zeus' ? 1000 + diff : -1000 + diff;
  if(over.kind === 'zero')  return over.loser  === 'Zeus' ? -1000 + diff : 1000 + diff;
  if(over.kind === 'bothfill' || over.kind === 'bothzero') return diff;
  if(over.kind === 'ruin')  return over.loser === 'Zeus' ? -1000 + diff : 1000 + diff;
  return diff;
}
// one memo PER POSITION, shared across orderings (key carries both queues, so it is sound)
function valueFn(){
  const memo = new Map();
  function key(st){
    return [st.seat, e.METERS.map(m => st.meters[m]).join(','),
      st.queue.Zeus.join(','), st.queue.Hades.join(','),
      (st.armed.Zeus ? 1 : 0) + '' + (st.armed.Hades ? 1 : 0),
      st.score.Zeus + ',' + st.score.Hades,
      st.over ? st.over.kind + ':' + (st.over.winner || '-') + ':' + (st.over.loser || '-') : '-'
    ].join('|');
  }
  function value(st){
    const k = key(st); if(memo.has(k)) return memo.get(k);
    let out;
    if(st.over) out = terminalValue(st.over, st.score);
    else {
      const a = value(e.move(st, 'left', cards, 't'));
      const b = value(e.move(st, 'right', cards, 't'));
      out = st.seat === 'Zeus' ? Math.max(a, b) : Math.min(a, b);
    }
    memo.set(k, out); return out;
  }
  return value;
}
function measure(state){
  const mover = state.seat, opp = mover === 'Zeus' ? 'Hades' : 'Zeus';
  const remain = state.queue[opp];
  if(!remain.length) return null;
  const orders = permute(remain);
  const value = valueFn();                     // shared memo for this position
  let vmin = Infinity, vmax = -Infinity, wins = 0, losses = 0, draws = 0;
  for(const ord of orders){
    const st = JSON.parse(JSON.stringify(state));
    st.queue[opp] = ord.slice(); delete st.fp;
    const v = value(st);
    if(v > 0) wins++; else if(v < 0) losses++; else draws++;
    if(v < vmin) vmin = v; if(v > vmax) vmax = v;
  }
  return { mover, oppLeft: remain.length, orders: orders.length, vmin, vmax, wins, losses, draws };
}
function classify(r){
  if(r.vmin > 0) return 'fixed:Zeus';
  if(r.vmax < 0) return 'fixed:Hades';
  if(r.vmin === 0 && r.vmax === 0) return 'fixed:draw';
  return 'order-decides';
}

function openingRow(seed){
  const st = e.init(seed, cards, null, { band: BAND, end: END });
  const r = measure(JSON.parse(JSON.stringify(st)));
  return Object.assign({ seed }, r, { verdict: classify(r) });
}

const which = process.argv[2] || 'openings';
if(which === 'openings'){
  console.log('hidden_order openings: band ' + BAND + ' end ' + END + ' value=Zeus-Hades (+-1000 decisive)');
  console.log('Zeus to move; Hades\'s 6 cards permuted over 720 hidden orders');
  const N = Number(process.argv[3] || 40);
  const rows = [];
  for(let seed = 1; seed <= N; seed++){
    const s = seed * 7919;                     // same seed family solve.js uses
    const r = openingRow(s);
    rows.push(r);
    console.log('seat-seed ' + s + '  V range [' + r.vmin + ' .. ' + r.vmax + ']  Z ' + r.wins + '/D ' + r.draws + '/H ' + r.losses + '  -> ' + r.verdict);
  }
  const tally = {};
  rows.forEach(r => { tally[r.verdict] = (tally[r.verdict] || 0) + 1; });
  console.log('');
  console.log('tally: ' + JSON.stringify(tally));
  console.log('order-decides ' + (tally['order-decides'] || 0) + ' of ' + rows.length +
    ' openings -> hidden order gives a real game in that many');
}