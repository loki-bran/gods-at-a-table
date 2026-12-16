// What is the current board worth, and what does each call do to that value?
// Usage: node position.js [--band 6] [--moves N] [--state <board file>] [--line]
// Value is ZeusScore - HadesScore from the seat to move, so a positive number means Zeus
// is winning under optimal play, and the printed per-call numbers are what each call is worth.
//
// A finished run is scored as an outcome first, then by margin: the winner gets +1000, a
// drawn ending scores the margin only. Until 2026-12-16 only `ruin` counted as terminal, so
// every rule.end "fillzero" ending (fill, zero, bothfill, bothzero) was scored as a bare
// score margin: a board where one side wins on the spot priced as 0-0 = 0 for both calls.
// Atsu caught it on the board at 6e66f53 (people 5, food 5, faith 3, coin 7, zeus-3):
// left is a Zeus win under fillzero, right is a Hades win, and both printed 0. `--line`
// prints the best play to the ending so the claim is a trace, not a number to trust.
//
// Moves come from the board file's own log, so any saved board prices from its own record.
const fs=require('fs');
const e=require('./engine.js'), cards=require('./cards.json');
const args=process.argv.slice(2);
const flag=n=>{const i=args.indexOf('--'+n); return i>=0?args[i+1]:null;};
const has=n=>args.includes('--'+n);
const start=JSON.parse(fs.readFileSync(flag('state')||'state/game-01.json','utf8'));
const band=+(flag('band')||start.rule.band||8);
start.rule=Object.assign({},start.rule,{band});

const memo=new Map();
function value(st){
  const key=[st.seat,e.METERS.map(m=>st.meters[m]).join(','),st.queue.Zeus.join(',')+'/'+st.queue.Hades.join(','),st.armed.Zeus+st.armed.Hades,
    st.score.Zeus+','+st.score.Hades,st.over?st.over.kind+':'+(st.over.winner||'-'):':-'].join('|');
  if(memo.has(key)) return memo.get(key);
  let out;
  if(st.over) out=e.outcomeValue(st);
  else { const vs=['left','right'].map(ch=>value(e.move(st,ch,cards,'t'))); out = st.seat==='Zeus'?Math.max(...vs):Math.min(...vs); }
  memo.set(key,out); return out;
}
function best(st,ch){ return value(e.move(st,ch,cards,'t')); }
function line(st){
  const out=[]; let cur=st;
  while(!cur.over){
    const c=e.currentCard(cur,cards);
    const L=best(cur,'left'), R=best(cur,'right');
    const ch = cur.seat==='Zeus' ? (L>=R?'left':'right') : (L<=R?'left':'right');
    out.push(cur.seat[0]+' '+c.id+' '+ch[0].toUpperCase());
    cur=e.move(cur,ch,cards,'t');
  }
  out.push('over '+cur.over.kind+' '+(cur.over.winner||'none')+' '+cur.score.Zeus+'-'+cur.score.Hades);
  return out.join(', ');
}
const all=start.log||[];
const moves=all.slice(0,+(flag('moves')||all.length));
const st=e.replay(e.init(start.seed,cards,start.first,start.rule),moves,cards);
console.log("log     first "+moves.length+" of "+all.length+" moves");
console.log("board   band "+band+(st.rule.end?" end "+st.rule.end:"")+"  turn "+st.turn+"  seat "+st.seat+"  meters "+e.METERS.map(m=>m+" "+st.meters[m]).join(', ')+"  fp "+st.fp);
const card=e.currentCard(st,cards);
console.log("card    "+card.id+"  "+JSON.stringify(card.left.fx)+" "+card.left.t+"  |  "+JSON.stringify(card.right.fx)+" "+card.right.t);
for(const ch of ['left','right']){
  const nx=e.move(st,ch,cards,'t');
  console.log("  "+ch.padEnd(5)+" -> value "+value(nx)+"  meters "+e.METERS.map(m=>m+" "+nx.meters[m]).join(', '));
}
console.log("position value (best play from here): "+value(st));
if(has('line')){
  for(const ch of ['left','right']) console.log("  "+ch.padEnd(5)+" line: "+line(e.move(st,ch,cards,'t')));
}
