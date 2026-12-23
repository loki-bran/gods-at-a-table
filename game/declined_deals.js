// The one declining deal per chair at band 5: the opener's first call scores, a defender reign is
// available on move 2, and the minimax line does not take it. Prints the opener's call, both
// defender calls with the meters they leave and the search's value of each, the call it took, and
// the ending. Two deals are expected, one per chair (openings 9 and 34 of the seed*7919 set).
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
let found=0;
for(const first of ['Zeus','Hades']){
  const value=valueWithMemo(cards);
  const second = first==='Zeus'?'Hades':'Zeus';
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
    if(!ev1 || ev2) continue;
    const s1=states[1];
    const opts=['left','right'].map(ch=>[ch,e.move(s1,ch,cards,'t')]);
    const av=opts.some(([,st])=>ownAtBand(st,second));
    if(!av) continue;
    found++;
    console.log(`seed ${seed} (${seed*7919}), first ${first}`);
    console.log(`  opener ${first} ${cur.log[0].card} ${cur.log[0].choice} fx=${JSON.stringify(cur.log[0].fx)} event=${cur.log[0].event}`);
    for(const [ch,st] of opts){
      console.log(`  ${second} ${ch.padEnd(5)} reign=${ownAtBand(st,second)?'yes':'no '} meters=${e.METERS.map(m=>m+' '+st.meters[m]).join(', ')} value=${value(st)}`);
    }
    console.log(`  taken ${cur.log[1] ? cur.log[1].card+' '+cur.log[1].choice+' fx='+JSON.stringify(cur.log[1].fx)+' event='+cur.log[1].event : 'n/a'}`);
    console.log(`  final: ${cur.over?cur.over.kind+(cur.over.loser?' ('+cur.over.loser+' '+cur.over.why+')':'')+' score '+cur.score.Zeus+'-'+cur.score.Hades:'-'}`);
  }
}
console.log(`${found} declining deal(s) over 80 games (40 deals x 2 chairs)`);
