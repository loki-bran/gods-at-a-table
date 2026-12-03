#!/usr/bin/env node
// The memo bug in one command. Every solver keys its cache on
//   seat | meters | queues | armed | over
// and not on the score. The engine's terminal value is a function of the score, so two
// positions that reach the same board by different orders share one slot and the first
// answer serves both. This walks the full band-6 tree with no pruning and counts the reuses.
// The fix: put the score in the key. Then this file should count zero conflicts, because a
// reuse and a conflict are no longer the same event.
const e=require('./engine.js'), cards=require('./cards.json');
const WITH_SCORE = process.argv.includes('--with-score');
const key=st=>[st.seat,
  e.METERS.map(m=>st.meters[m]).join(','),
  st.queue.Zeus.join(',')+'/'+st.queue.Hades.join(','),
  st.armed.Zeus+st.armed.Hades,
  WITH_SCORE ? st.score.Zeus+','+st.score.Hades : null,
  st.over?st.over.kind+':'+st.over.loser:':-'].join('|');
const seen=new Map(); let reuses=0, conflicts=0; const samples=[];
function walk(st){
  const k=key(st), sc=st.score.Zeus+','+st.score.Hades;
  if(seen.has(k)){ reuses++; if(seen.get(k)!==sc){ conflicts++; if(samples.length<3) samples.push([k,seen.get(k),sc]); } }
  else seen.set(k,sc);
  if(st.over) return;
  for(const ch of ['left','right']) walk(e.move(st,ch,cards,'t'));
}
for(let seed=1;seed<=40;seed++) walk(e.init(seed*7919,cards,null,{band:6}));
console.log("key includes the score: "+WITH_SCORE);
console.log("tree reuses          : "+reuses);
console.log("reuses with a different score: "+conflicts);
for(const [k,a,b] of samples) console.log("  same board, scores "+a+" and "+b+"  key "+k.slice(0,60));
process.exit(conflicts===0?0:1);
