// The second-move cell at band 5: after the opener's actual call, does the defender have a
// call that scores a clean reign? A point is not cancelled by the reply; both seats can score.
// The opener's actual call is a scoring call if the top card carries one (left preferred;
// the other tie-break was checked and gives the same counts), otherwise left.
// Two definitions, printed side by side: "available" = a defender call ends in clean:<defender>;
// "taken" = the minimax line actually plays one (ties go right, the same tie-break as solve.js).
// Usage: node open_reply.js [--band 5]
const e=require('./engine.js'), cards=require('./cards.json');
const i=process.argv.indexOf('--band'); const BAND=i>=0?+process.argv[i+1]:5;
const other=f=>f==='Zeus'?'Hades':'Zeus';

function value(st,memo){
  const over = st.over ? st.over.kind+":"+st.over.loser : "-";
  const key=[st.seat,e.METERS.map(m=>st.meters[m]).join(","),st.queue.Zeus.join(",")+"/"+st.queue.Hades.join(","),st.armed.Zeus+st.armed.Hades,st.score.Zeus+","+st.score.Hades,over].join("|");
  if(memo.has(key)) return memo.get(key);
  let out;
  if(st.over){ out = st.over.kind==="ruin" ? (st.over.loser==="Zeus"?-1000+st.score.Zeus-st.score.Hades:1000+st.score.Zeus-st.score.Hades) : st.score.Zeus-st.score.Hades; }
  else { const vals=["left","right"].map(ch=>value(e.move(st,ch,cards,"t"),memo)); out = st.seat==="Zeus"?Math.max(...vals):Math.min(...vals); }
  memo.set(key,out); return out;
}

console.log(`band ${BAND}: opener's first call and the defender's reply, 40 deals per chair`);
for(const first of ['Zeus','Hades']){
  const o=other(first);
  let opener=0, avail=0, taken=0, indiff=0, both=0, openerOnly=0, defenderOnly=0, neither=0, openerOnlyTaken=0;
  let knock=0, replyFixes=0, replyAfterScore=0;
  for(let seed=1;seed<=40;seed++){
    const s=e.init(seed*7919,cards,first,{band:BAND});
    const L=e.move(s,'left',cards,'t'), R=e.move(s,'right',cards,'t');
    const pick = L.score[first]===1 ? L : (R.score[first]===1 ? R : L);
    const scored = pick.score[first]===1;
    const knocked=Object.keys(s.meters).filter(m=>pick.meters[m]<s.meters[m]);
    let def=false, fixes=false;
    for(const ch of ['left','right']){
      const y=e.move(pick,ch,cards,'t');
      if(y.log[y.log.length-1].event==='clean:'+o){
        def=true;
        if(knocked.some(m=>y.meters[m]>pick.meters[m])) fixes=true;
        break;
      }
    }
    // taken: does the minimax line's defender call end in clean:<o>? ties go right.
    const memo=new Map();
    const yl=e.move(pick,'left',cards,'t'), yr=e.move(pick,'right',cards,'t');
    const vl=value(yl,memo), vr=value(yr,memo);
    const best = o==='Zeus' ? (vr>=vl?yr:yl) : (vr<=vl?yr:yl);
    const took = best.log[best.log.length-1].event==='clean:'+o;
    const bestV = value(best,memo);
    const cleanTied = [yl,yr].some(y=>y.log[y.log.length-1].event==='clean:'+o && value(y,memo)===bestV);
    if(avail&&!took&&cleanTied) indiff++;
    if(took) taken++;
    if(scored) opener++;
    if(def) avail++;
    if(scored&&def) both++;
    if(scored&&!def) openerOnly++;
    if(scored&&!took) openerOnlyTaken++;
    if(!scored&&def) defenderOnly++;
    if(!scored&&!def) neither++;
    if(scored&&knocked.length) knock++;
    if(scored&&def){ replyAfterScore++; if(fixes) replyFixes++; }
  }
  console.log(`  first ${first.padEnd(5)} opener scores ${opener}`);
  console.log(`    reply available ${avail}  taken ${taken}  indifferent ${indiff}`);
  console.log(`    by available: both ${both}  opener-only ${openerOnly}  defender-only ${defenderOnly}  neither ${neither}`);
  console.log(`    by taken:     opener-only ${openerOnlyTaken}`);
  console.log(`    opener-scoring deals with a reply: ${replyAfterScore} of ${opener}; reply raises the knocked meter in ${replyFixes} of them`);
}
