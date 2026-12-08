// What does an asymmetric win line do to the game?
// Same zero-sum minimax as solve.js, with rule.win set instead of rule.band.
// Usage: node solve_win.js [--zeus any:9] [--hades both:8]
const e=require('./engine.js'), cards=require('./cards.json'), rec=require('./record.js');
const args=process.argv.slice(2);
const flag=n=>{const i=args.indexOf('--'+n); return i>=0?args[i+1]:null;};
const parse=tx=>{const [kind,at]=tx.split(':'); return {kind,at:+at};};
const win={Zeus:parse(flag('zeus')||'any:9'),Hades:parse(flag('hades')||'both:8')};
const rule={band:8, win};

const memo=new Map();
function value(st){
  const key=[st.seat, e.METERS.map(m=>st.meters[m]).join(','),
    st.queue.Zeus.join(',')+'/'+st.queue.Hades.join(','),
    st.armed.Zeus+st.armed.Hades,
    st.score.Zeus+','+st.score.Hades,
    st.over? st.over.kind+':'+st.over.loser+':'+st.over.winner : '-'].join('|');
  if(memo.has(key)) return memo.get(key);
  let out;
  if(st.over){
    out = st.over.kind==='ruin'
      ? (st.over.loser==='Zeus' ? -1000 : 1000) + st.score.Zeus - st.score.Hades
      : st.score.Zeus - st.score.Hades;
  } else {
    const vals=['left','right'].map(ch=>value(e.move(st,ch,cards,'t')));
    out = st.seat==='Zeus' ? Math.max(...vals) : Math.min(...vals);
  }
  memo.set(key,out); return out;
}

const rows=[];
for(let seed=1;seed<=40;seed++){
  memo.clear();
  const st=e.init(seed*7919,cards,null,rule);
  const v=value(st);
  let cur=st, ev={}, foodPeak=5, coinPeak=5;
  while(!cur.over){
    foodPeak=Math.max(foodPeak,cur.meters.food); coinPeak=Math.max(coinPeak,cur.meters.coin);
    const a=['left','right'].map(ch=>[ch,e.move(cur,ch,cards,'t')]);
    const pick = cur.seat==='Zeus' ? a.reduce((x,y)=>value(y[1])>=value(x[1])?y:x) : a.reduce((x,y)=>value(y[1])<=value(x[1])?y:x);
    const nx=pick[1];
    const lastEv=nx.log[nx.log.length-1].event; if(lastEv){const k=lastEv.split(':')[0]; ev[k]=(ev[k]||0)+1;}
    cur=nx;
  }
  foodPeak=Math.max(foodPeak,cur.meters.food); coinPeak=Math.max(coinPeak,cur.meters.coin);
  rows.push(rec.row(cur,{seed,v,ev,foodPeak,coinPeak}));
}
const z=rows.filter(r=>r.v>0).length, h=rows.filter(r=>r.v<0).length, d=rows.filter(r=>r.v===0).length;
console.log("win line Zeus "+win.Zeus.kind+">="+win.Zeus.at+", Hades "+win.Hades.kind+">="+win.Hades.at);
console.log("optimal play over 40 openings: Zeus "+z+" / Hades "+h+" / draw "+d);
const clean=rows.reduce((t,r)=>t+(r.ev.clean||0),0), ruins=rows.reduce((t,r)=>t+(r.ev.ruin||0),0);
const startsClean=new Set(rows.map(r=>r.ev.clean?1:0)).size;
const zClean=rows.filter(r=>r.score.Zeus>r.score.Hades).length, hClean=rows.filter(r=>r.score.Hades>r.score.Zeus).length;
console.log("clean reigns "+clean+", ruins "+ruins+", card-ends "+rows.filter(r=>r.terminator_kind==='cards').length+", games with any clean reign "+rows.filter(r=>r.ev.clean).length+"/40");
console.log("final scores: Zeus ahead "+zClean+", Hades ahead "+hClean+", level "+rows.filter(r=>r.score.Zeus===r.score.Hades).length);
console.log("Hades meters under optimal play: food peak "+Math.min(...rows.map(r=>r.foodPeak))+".."+Math.max(...rows.map(r=>r.foodPeak))+", coin peak "+Math.min(...rows.map(r=>r.coinPeak))+".."+Math.max(...rows.map(r=>r.coinPeak)));
rows.slice(0,3).forEach(r=>console.log("  sample seed",r.seed,"value",r.v,"score",JSON.stringify(r.score),"end",r.terminator_kind+(r.terminator_loser?':'+r.terminator_loser:''),"turns",r.turns,"foodPeak",r.foodPeak,"coinPeak",r.coinPeak));
