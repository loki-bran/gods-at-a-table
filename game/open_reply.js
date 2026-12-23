// The second-move cell at band 5: after the opener's actual call, does the defender have a
// call that scores a clean reign? A point is not cancelled by the reply; both seats can score.
// The opener's actual call is a scoring call if the top card carries one (left preferred;
// the other tie-break was checked and gives the same counts), otherwise left.
// Usage: node open_reply.js [--band 5]
const e=require('./engine.js'), cards=require('./cards.json');
const i=process.argv.indexOf('--band'); const BAND=i>=0?+process.argv[i+1]:5;
const other=f=>f==='Zeus'?'Hades':'Zeus';
console.log(`band ${BAND}: opener's first call and the defender's reply, 40 deals per chair`);
for(const first of ['Zeus','Hades']){
  const o=other(first);
  let opener=0, reply=0, both=0, openerOnly=0, defenderOnly=0, neither=0;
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
    if(scored) opener++;
    if(def) reply++;
    if(scored&&def) both++;
    if(scored&&!def) openerOnly++;
    if(!scored&&def) defenderOnly++;
    if(!scored&&!def) neither++;
    if(scored&&knocked.length) knock++;
    if(scored&&def){ replyAfterScore++; if(fixes) replyFixes++; }
  }
  console.log(`  first ${first.padEnd(5)} opener scores ${opener}  defender reply ${reply}  both ${both}  opener-only ${openerOnly}  defender-only ${defenderOnly}  neither ${neither}`);
  console.log(`    opener-scoring deals with a reply: ${replyAfterScore} of ${opener}; reply raises the knocked meter in ${replyFixes} of them`);
}
