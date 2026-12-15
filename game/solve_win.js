// What does an asymmetric win line do to the game?
// Same zero-sum minimax as solve.js, with rule.win set instead of rule.band.
// The first seat is a flag here too: the same 40 deals are played from both chairs by default,
// because a number measured from one chair is that chair's number, not the deck's.
// Usage: node solve_win.js [--zeus any:9] [--hades both:8] [--first Zeus|Hades|both]
const e=require('./engine.js'), cards=require('./cards.json'), rec=require('./record.js');
const args=process.argv.slice(2);
const flag=n=>{const i=args.indexOf('--'+n); return i>=0?args[i+1]:null;};
const parse=tx=>{const [kind,at]=tx.split(':'); return {kind,at:+at};};
const win={Zeus:parse(flag('zeus')||'any:9'),Hades:parse(flag('hades')||'both:8')};
const rule={band:8, win};
const FIRST=(flag('first')||'both').toLowerCase();
const SEATS=FIRST==='both'?['Zeus','Hades']:[FIRST==='hades'?'Hades':'Zeus'];
if(FIRST!=='both'&&FIRST!=='zeus'&&FIRST!=='hades'){
  console.error('usage: node solve_win.js [--zeus any:9] [--hades both:8] [--first Zeus|Hades|both]'); process.exit(2);
}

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

function play(first){
  const rows=[];
  for(let seed=1;seed<=40;seed++){
    memo.clear();
    const st=e.init(seed*7919,cards,first,rule);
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
    rows.push(rec.row(cur,{seed,v,ev,foodPeak,coinPeak,first}));
  }
  return rows;
}
const count=rows=>[rows.filter(r=>r.v>0).length, rows.filter(r=>r.v<0).length, rows.filter(r=>r.v===0).length];

console.log("win line Zeus "+win.Zeus.kind+">="+win.Zeus.at+", Hades "+win.Hades.kind+">="+win.Hades.at);
const all=[];
for(const first of SEATS){
  const t0=Date.now();
  const rows=play(first);
  all.push(...rows);
  const [z,h,d]=count(rows);
  console.log("first "+first.padEnd(5)+" optimal play over 40 deals: Zeus "+z+" / Hades "+h+" / draw "+d);
  const clean=rows.reduce((t,r)=>t+(r.ev.clean||0),0), ruins=rows.reduce((t,r)=>t+(r.ev.ruin||0),0);
  console.log("             clean reigns "+clean+", ruins "+ruins+", card-ends "+rows.filter(r=>r.terminator_kind==='cards').length+", games with any clean reign "+rows.filter(r=>r.ev.clean).length+"/40");
}
const [z,h,d]=count(all);
const n=all.length;
console.log("pooled      optimal play over "+n+" games (40 deals x "+SEATS.length+" chair"+(SEATS.length>1?"s":"")+"): Zeus "+z+" / Hades "+h+" / draw "+d);
const zClean=all.filter(r=>r.score.Zeus>r.score.Hades).length, hClean=all.filter(r=>r.score.Hades>r.score.Zeus).length;
console.log("            final scores: Zeus ahead "+zClean+", Hades ahead "+hClean+", level "+all.filter(r=>r.score.Zeus===r.score.Hades).length);
all.slice(0,3).forEach(r=>console.log("  sample first",r.first||'Zeus',"seed",r.seed,"value",r.v,"score",JSON.stringify(r.score),"end",r.terminator_kind+(r.terminator_loser?':'+r.terminator_loser:''),"turns",r.turns,"foodPeak",r.foodPeak,"coinPeak",r.coinPeak));
