// The build-day question: if the asymmetry moves into the cards (not a per-seat win line),
// does the card that pays Hades actually pay him at the band where the game decides?
//   node solve_deck.js --band 5 --card C
// --card none (base) | A (free food) | C (food +2, faith -2) | D (food +2, people -2)
// Win line is both>=band on both seats, same as the symmetric line solve_win.js measures.
// One script for band and card together, because the README's open question is one decision:
// the band sets whether the game decides, and the card then decides who it decides for.
const e=require('./engine.js'), base=require('./cards.json'), rec=require('./record.js');
const args=process.argv.slice(2);
const flag=n=>{const i=args.indexOf('--'+n); return i>=0?args[i+1]:null;};
const BAND=+(flag('band')||5), CARD=flag('card')||'none';
const clone=o=>JSON.parse(JSON.stringify(o));
const cards=clone(base);
if(CARD==='A') cards.find(x=>x.id==='hades-4').left.fx={food:2};
if(CARD==='C') cards.find(x=>x.id==='hades-4').left.fx={food:2,faith:-2};
if(CARD==='D') cards.find(x=>x.id==='hades-4').left.fx={food:2,people:-2};
const rule={band:BAND, win:{Zeus:{kind:'both',at:BAND},Hades:{kind:'both',at:BAND}}};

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
console.log("band "+BAND+", card "+CARD+", win both>="+BAND+" on both seats");
console.log("optimal play over 40 openings: Zeus "+z+" / Hades "+h+" / draw "+d);
const clean=rows.reduce((t,r)=>t+(r.ev.clean||0),0), ruins=rows.reduce((t,r)=>t+(r.ev.ruin||0),0);
console.log("clean reigns "+clean+", ruins "+ruins+", card-ends "+rows.filter(r=>r.terminator_kind==='cards').length+", games with any clean reign "+rows.filter(r=>r.ev.clean).length+"/40");
console.log("final scores: Zeus ahead "+rows.filter(r=>r.score.Zeus>r.score.Hades).length+", Hades ahead "+rows.filter(r=>r.score.Hades>r.score.Zeus).length+", level "+rows.filter(r=>r.score.Zeus===r.score.Hades).length);
