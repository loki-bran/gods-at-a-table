// What is the current board worth, and what does each call do to that value?
// Usage: node position.js [--band 6] [--moves N]
// Value is ZeusScore - HadesScore from the seat to move, so a positive number means Zeus
// is winning under optimal play, and the printed per-call numbers are what each call is worth.
const fs=require('fs');
const e=require('./engine.js'), cards=require('./cards.json');
const args=process.argv.slice(2);
const flag=n=>{const i=args.indexOf('--'+n); return i>=0?args[i+1]:null;};
const band=+(flag('band')||(JSON.parse(fs.readFileSync('state/game-01.json','utf8')).rule.band||8));
const start=JSON.parse(fs.readFileSync('state/game-01.json','utf8'));
start.rule=Object.assign({},start.rule,{band});

const memo=new Map();
function value(st){
  const key=[st.seat,e.METERS.map(m=>st.meters[m]).join(','),st.queue.Zeus.join(',')+'/'+st.queue.Hades.join(','),st.armed.Zeus+st.armed.Hades,
    st.score.Zeus+','+st.score.Hades,st.over?st.over.kind+':'+st.over.loser:':-'].join('|');
  if(memo.has(key)) return memo.get(key);
  let out;
  if(st.over) out = st.over.kind==='ruin' ? (st.over.loser==='Zeus'?-1000:1000)+st.score.Zeus-st.score.Hades : st.score.Zeus-st.score.Hades;
  else { const vs=['left','right'].map(ch=>value(e.move(st,ch,cards,'t'))); out = st.seat==='Zeus'?Math.max(...vs):Math.min(...vs); }
  memo.set(key,out); return out;
}
const all=JSON.parse(fs.readFileSync('state/moves.json','utf8'));
const moves=all.slice(0,+(flag('moves')||all.length));
const st=e.replay(JSON.parse(JSON.stringify(e.init(start.seed,cards,start.first,start.rule))),moves,cards);
console.log("log     first "+moves.length+" of "+all.length+" moves");
console.log("board   band "+band+"  turn "+st.turn+"  seat "+st.seat+"  meters "+e.METERS.map(m=>m+" "+st.meters[m]).join(', ')+"  fp "+st.fp);
const card=e.currentCard(st,cards);
console.log("card    "+card.id+"  "+JSON.stringify(card.left.fx)+" "+card.left.t+"  |  "+JSON.stringify(card.right.fx)+" "+card.right.t);
for(const ch of ['left','right']){
  const nx=e.move(st,ch,cards,'t');
  console.log("  "+ch.padEnd(5)+" -> value "+value(nx)+"  meters "+e.METERS.map(m=>m+" "+nx.meters[m]).join(', '));
}
console.log("position value (best play from here): "+value(st));
