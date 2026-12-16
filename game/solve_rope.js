// How much rope does the losing seat actually get?
// Both of Zeus's calls on the live board are worth 0 under optimal play, so the
// minimax number cannot pick between them. This counts, for each of his calls,
// what happens if Zeus plays optimally afterwards and Hades plays ARBITRARILY.
// The sequence count is 2^(cards Hades still holds): on the board where this was written he
// held 3 cards, so 8. Every sequence is scored.
// A call that draws against all 8 gives Hades no free square; a call that hands
// Zeus a win in k of 8 is a call that survives k of Hades' mistakes.
//
// Usage: node solve_rope.js [--band 6] [--moves N] [--counts] [--state <board file>]
// --counts prints only the per-call value and the eight-run tally; without it the
// eight sequences print one per line.
// --moves N replays only the first N logged moves, so a past board can be re-checked
// instead of trusted.
const fs=require('fs'), e=require('./engine.js'), cards=require('./cards.json');
const args=process.argv.slice(2);
const flag=n=>{const i=args.indexOf('--'+n); return i>=0?args[i+1]:null;};
const has=n=>args.includes('--'+n);
const start=JSON.parse(fs.readFileSync(flag('state')||'state/game-01.json','utf8'));
const band=+(flag('band')||start.rule.band||8);
start.rule=Object.assign({},start.rule,{band});

const memo=new Map();
function value(st){
  const key=[st.seat,e.METERS.map(m=>st.meters[m]).join(','),st.queue.Zeus.join(',')+'/'+st.queue.Hades.join(','),
    st.armed.Zeus+st.armed.Hades, st.score.Zeus+','+st.score.Hades, st.over?st.over.kind+':'+st.over.loser+':'+((st.over.loser==='Zeus')?-1000:1000):':-'].join('|');
  if(memo.has(key)) return memo.get(key);
  let out;
  if(st.over){
    out = e.outcomeValue(st);
  } else {
    const vs=['left','right'].map(ch=>value(e.move(st,ch,cards,'t')));
    out = st.seat==='Zeus'?Math.max(...vs):Math.min(...vs);
  }
  memo.set(key,out); return out;
}
function bestMove(st){
  for(const ch of ['left','right']) if(value(e.move(st,ch,cards,'t'))===value(st)) return ch;
  return 'left';
}
// one full run given a list of Hades choices (applied whenever Hades moves)
function run(st, hadesChoices){
  let cur=st, i=0;
  while(!cur.over){
    const ch = cur.seat==='Hades' ? hadesChoices[i++] : bestMove(cur);
    cur=e.move(cur,ch,cards,'t');
  }
  // Named for the seat that is ruined. This read 'HADES RUIN' on a row where Zeus was the
  // loser, and the tally under it printed the same inversion (Atsu's board, 2026-12-16).
  const t = cur.over.kind==='ruin' ? (cur.over.loser==='Zeus'?'ZEUS RUIN':'HADES RUIN') : null;
  // The winner comes from the ending itself. Reading it off the score turned every fillzero
  // fill/zero win at 0-0 into a draw (Atsu, 2026-12-16).
  return {zs:cur.score.Zeus, hs:cur.score.Hades, ruin:t, winner:cur.over.winner,
    over:cur.over.kind, meters:cur.meters};
}
const moves=start.log&&start.log.length?start.log:JSON.parse(fs.readFileSync('state/moves.json','utf8'));
const upto=flag('moves')?+flag('moves'):moves.length;
const live=e.replay(JSON.parse(JSON.stringify(e.init(start.seed,cards,start.first,start.rule))),
  moves.slice(0,upto),cards);
console.log("log     first "+upto+" of "+moves.length+" moves");
console.log("board   band "+band+"  turn "+live.turn+"  seat "+live.seat+"  fp "+live.fp+
  "  meters "+e.METERS.map(m=>m+" "+live.meters[m]).join(', '));
console.log("minimax value from here: "+value(live));
// His decision count is how many cards he still holds, not a fixed 3: a board with one card
// left has two sequences, and asking for eight would repeat the same run eight times.
const k=live.queue.Hades.length, seqs=1<<k;
for(const ch of ['left','right']){
  const nx=e.move(live,ch,cards,'loki');
  const tally={zeus:0,hades:0,draw:0,ruinZeus:0,ruinHades:0};
  const rows=[];
  for(let mask=0;mask<seqs;mask++){
    const hs=Array.from({length:k},(_,j)=>((mask>>j)&1)?'right':'left');
    const r=run(nx,hs);
    if(r.over==='ruin'){ if(r.winner==='Hades') tally.ruinZeus++; else tally.ruinHades++; }
    else if(r.winner==='Zeus') tally.zeus++; else if(r.winner==='Hades') tally.hades++; else tally.draw++;
    rows.push(hs.join('/')+" -> Z"+r.zs+" H"+r.hs+(r.ruin?" "+r.ruin:""));
  }
  const a=e.move(live,ch,cards,'loki').meters;
  console.log("  "+ch.padEnd(5)+" value "+value(nx)+"  meters "+e.METERS.map(m=>m+" "+a[m]).join(', '));
  console.log("        zeus "+tally.zeus+"  draw "+tally.draw+"  hades "+tally.hades+
    (tally.ruinZeus?", zeus ruined "+tally.ruinZeus:"")+(tally.ruinHades?", hades ruined "+tally.ruinHades:""));
  if(!has('counts')) for(const r of rows) console.log("        "+r);
}