// What is the game actually worth to a player who does not make mistakes?
// Zero-sum minimax over the fixed deck order; value = ZeusScore - HadesScore.
const e=require('./engine.js'), cards=require('./cards.json');
// The first seat is a flag, default both: a row measured from one chair is that chair's row.
const args=process.argv.slice(2);
const fi=args.indexOf('--first'); const FIRST=(fi>=0?args[fi+1]||'both':'both').toLowerCase();
if(!['both','zeus','hades'].includes(FIRST)){ console.error('usage: node solve.js [--first Zeus|Hades|both]'); process.exit(2); }
const CHAIRS=FIRST==='both'?['Zeus','Hades']:[FIRST==='hades'?'Hades':'Zeus'];
const memo=new Map();
function value(st){
  const seat=st.seat;
  const over = st.over ? st.over.kind+":"+st.over.loser : "-";
  const key = [seat, e.METERS.map(m=>st.meters[m]).join(","), st.queue.Zeus.join(",")+"/"+st.queue.Hades.join(","), st.armed.Zeus+st.armed.Hades, st.score.Zeus+","+st.score.Hades, over].join("|");
  if(memo.has(key)) return memo.get(key);
  let out;
  if(st.over){
    if(st.over.kind==="ruin"){
      out = st.over.loser==="Zeus" ? -1000 + st.score.Zeus - st.score.Hades : 1000 + st.score.Zeus - st.score.Hades;
    } else {
      out = st.score.Zeus - st.score.Hades;
    }
  } else {
    const vals=["left","right"].map(ch=>value(e.move(st,ch,cards,"t")));
    out = seat==="Zeus" ? Math.max(...vals) : Math.min(...vals);
  }
  memo.set(key,out);
  return out;
}
for(const band of [6,7,8]){
let rows=[];
for(const first of CHAIRS) for(let seed=1;seed<=40;seed++){
  memo.clear();
  const st=e.init(seed*7919,cards,first,{band:band});
  const v=value(st);
  // play the optimal line and record events
  let cur=st, ev={};
  while(!cur.over){
    const a=["left","right"].map(ch=>[ch,e.move(cur,ch,cards,"t")]);
    const pick = cur.seat==="Zeus" ? a.reduce((x,y)=>value(y[1])>=value(x[1])?y:x) : a.reduce((x,y)=>value(y[1])<=value(x[1])?y:x);
    const nx=pick[1];
    const lastEv=nx.log[nx.log.length-1].event; if(lastEv) ev[lastEv.split(":")[0]]=(ev[lastEv.split(":")[0]]||0)+1;
    cur=nx;
  }
  rows.push({first, seed, v, score:cur.score, over:cur.over.kind+(cur.over.loser?":"+cur.over.loser:""), turns:cur.turn, ev});
}
const n=rows.length;
for(const first of CHAIRS){
  const sub=rows.filter(r=>r.first===first);
  const z=sub.filter(r=>r.v>0).length, h=sub.filter(r=>r.v<0).length, d=sub.filter(r=>r.v===0).length;
  console.log("band "+band+"+ first "+first.padEnd(5)+": optimal play gives Zeus "+z+" / Hades "+h+" / draw "+d+" out of "+sub.length+" deals");
}
const z=rows.filter(r=>r.v>0).length, h=rows.filter(r=>r.v<0).length, d=rows.filter(r=>r.v===0).length;
if(CHAIRS.length>1) console.log("band "+band+"+ pooled "+CHAIRS.length+" chairs: Zeus "+z+" / Hades "+h+" / draw "+d+" out of "+n+" games");
if(band===8) rows.slice(0,3).forEach(r=>console.log("  sample seed",r.seed,"value",r.v,"score",JSON.stringify(r.score),"end",r.over,"turns",r.turns,"events",JSON.stringify(r.ev)));
const clean=rows.reduce((t,r)=>t+(r.ev.clean||0),0), ruins=rows.reduce((t,r)=>t+(r.ev.ruin||0),0);
console.log("  clean reigns "+clean+", ruins "+ruins+", card-ends "+rows.filter(r=>r.over==="cards").length);
}
