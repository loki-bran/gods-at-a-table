// Band 5's free point: is it the chair, or does it cancel on move 2?
// Same 40 deals, base deck, same minimax as open_score.js. Records:
//   move1 = the opener's minimax first call is a reign
//   move2 = the defender's minimax second call is a reign
//   avail2 = after the opener's actual call, SOME defender call leaves both defender meters
//            at band (a reign available whether or not the search takes it). The gap between
//            move2 and avail2 is the search declining; the gap between avail2 and 40 is the
//            opener's call having denied the point outright.
const e=require('./engine.js'), base=require('./cards.json');
const clone=o=>JSON.parse(JSON.stringify(o));
const ownAtBand=(st,g)=>e.OWN[g].every(m=>st.meters[m]>=5);
function valueWithMemo(cards){
  const memo=new Map();
  function value(st){
    const key=[st.seat, e.METERS.map(m=>st.meters[m]).join(','),
      st.queue.Zeus.join(',')+'/'+st.queue.Hades.join(','),
      st.armed.Zeus+st.armed.Hades,
      st.score.Zeus+','+st.score.Hades,
      st.over? st.over.kind+':'+st.over.loser+':'+st.over.winner : '-'].join('|');
    if(memo.has(key)) return memo.get(key);
    let out;
    if(st.over) out=e.outcomeValue(st);
    else {
      const vals=['left','right'].map(ch=>value(e.move(st,ch,cards,'t')));
      out = st.seat==='Zeus' ? Math.max(...vals) : Math.min(...vals);
    }
    memo.set(key,out); return out;
  }
  value.memo=memo; return value;
}
const cards=clone(base);
for(const first of ['Zeus','Hades']){
  const value=valueWithMemo(cards);
  const second = first==='Zeus'?'Hades':'Zeus';
  let both=0, only1=0, only2=0, neither=0, avail2=0, taken2=0;
  const tax=[0,0]; // opener's first call: 0 = -2 on an opponent meter, 1 = -2 on own meter
  for(let seed=1;seed<=40;seed++){
    value.memo.clear();
    let cur=e.init(seed*7919,cards,first,{band:5});
    const states=[cur];
    while(!cur.over){
      const a=['left','right'].map(ch=>[ch,e.move(cur,ch,cards,'t')]);
      const pick = cur.seat==='Zeus' ? a.reduce((x,y)=>value(y[1])>=value(x[1])?y:x) : a.reduce((x,y)=>value(y[1])<=value(x[1])?y:x);
      cur=pick[1]; states.push(cur);
    }
    const ev1=cur.log[0].event==='clean:'+first;
    const ev2=cur.log.length>1 && cur.log[1].event==='clean:'+second;
    if(ev1&&ev2) both++; else if(ev1) only1++; else if(ev2) only2++; else neither++;
    // the -2 in the opener's first call, own or opponent
    const fx=cur.log[0].fx, own=e.OWN[first];
    const minus=Object.keys(fx).filter(m=>fx[m]<0);
    tax[minus.every(m=>own.includes(m))?1:0]++;
    // availability of a defender reign after the opener's actual first call
    const s1=states[1];
    const av=['left','right'].some(ch=>ownAtBand(e.move(s1,ch,cards,'t'),second));
    if(av) avail2++;
    if(ev2) taken2++;
  }
  console.log(`band 5, first ${first}: both ${both}  opener-only ${only1}  defender-only ${only2}  neither ${neither}`);
  console.log(`  defender reign available on move 2: ${avail2}/40, taken by the search: ${taken2}/40`);
  console.log(`  opener's first call -2 side: opponent meter ${tax[0]}, own meter ${tax[1]}`);
}
