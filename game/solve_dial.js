// Atsu's edit, measured: hades-4 left becomes food +2 / people -2 instead of coin -2.
// The point of the change is that Hades stops paying for his scarce meter out of his own
// pair; the cost lands on Zeus's people instead. Conserved total stays 20.
// Runs the dial against the base deck at band 6 (the chosen line) and band 8.
const e=require('./engine.js'), base=require('./cards.json');
const clone=o=>JSON.parse(JSON.stringify(o));

// 'dial'   tax leaves Hades's pair: food +2 / people -2 (Atsu's edit)
// 'inside' the control: same food +2, only the payer changes, still inside Hades's pair
function cardsFor(mode){
  if(mode==='base') return base;
  const c=clone(base);
  c.find(x=>x.id==='hades-4').left.fx = mode==='dial' ? {food:2, people:-2} : {food:2, faith:-2};
  return c;
}

function run(cards, band){
  const memo=new Map();
  const keyOf=st=>[st.seat,e.METERS.map(m=>st.meters[m]).join(','),st.queue.Zeus.join(',')+'/'+st.queue.Hades.join(','),
    st.armed.Zeus+st.armed.Hades,st.score.Zeus+','+st.score.Hades,st.over?st.over.kind+':'+st.over.loser:':-'].join('|');
  function value(st){
    const k=keyOf(st); if(memo.has(k)) return memo.get(k);
    let out;
    if(st.over) out = st.over.kind==='ruin' ? (st.over.loser==='Zeus'?-1000:1000)+st.score.Zeus-st.score.Hades : st.score.Zeus-st.score.Hades;
    else { const vs=['left','right'].map(ch=>value(e.move(st,ch,cards,'t'))); out = st.seat==='Zeus'?Math.max(...vs):Math.min(...vs); }
    memo.set(k,out); return out;
  }
  const rows=[];
  for(let seed=1;seed<=40;seed++){
    memo.clear();
    const st=e.init(seed*7919,cards,"Zeus",{band});
    const v=value(st);
    let cur=st, foodPeak=5;
    const branch={};
    while(!cur.over){
      foodPeak=Math.max(foodPeak,cur.meters.food);
      const a=['left','right'].map(ch=>[ch,e.move(cur,ch,cards,'t')]);
      const pick=(cur.seat==='Zeus'?a.reduce((x,y)=>value(y[1])>=value(x[1])?y:x):a.reduce((x,y)=>value(y[1])<=value(x[1])?y:x))[1];
      if(cur.seat==='Hades'){ const l=pick.log[pick.log.length-1]; branch[l.card+'/'+l.choice]=(branch[l.card+'/'+l.choice]||0)+1; }
      cur=pick;
    }
    foodPeak=Math.max(foodPeak,cur.meters.food);
    rows.push({seed,v,score:cur.score,over:cur.over.kind,turns:cur.turn,foodPeak,branch,
      clean:cur.score.Zeus+cur.score.Hades});
  }
  return rows;
}

function line(label,rows){
  const z=rows.filter(r=>r.v>0).length,h=rows.filter(r=>r.v<0).length,d=rows.filter(r=>r.v===0).length;
  const clean=rows.reduce((t,r)=>t+r.clean,0);
  const gamesClean=rows.filter(r=>r.clean>0).length;
  const ruins=rows.filter(r=>r.over==='ruin').length;
  const h4l=rows.reduce((t,r)=>t+(r.branch['hades-4/left']||0),0);
  const fp=Math.min(...rows.map(r=>r.foodPeak))+'..'+Math.max(...rows.map(r=>r.foodPeak));
  const turns=Math.min(...rows.map(r=>r.turns))+'..'+Math.max(...rows.map(r=>r.turns));
  console.log(label.padEnd(14)+'Zeus '+z+'  Hades '+h+'  draw '+d+
    '  | clean reigns '+clean+' in '+gamesClean+'/40 games  | ruins '+ruins+
    '  | food peak '+fp+'  | turns '+turns+'  | hades-4/left '+h4l);
  return rows;
}

console.log('first seat Zeus only: this script does not yet deal both chairs (solve_win.js and solve.js do)');
for(const band of [6,8]){
  const b=line('band '+band+' base',run(cardsFor('base'),band));
  const ins=line('band '+band+' inside',run(cardsFor('inside'),band));
  const d=line('band '+band+' dial',run(cardsFor('dial'),band));
  const changedIns=b.filter((r,i)=>r.v!==ins[i].v).length;
  const changed=b.filter((r,i)=>r.v!==d[i].v).length;
  const hDelta=d.filter(r=>r.v<0).length-b.filter(r=>r.v<0).length;
  const zDelta=d.filter(r=>r.v>0).length-b.filter(r=>r.v>0).length;
  console.log('  inside vs base at band '+band+': '+changedIns+' of 40 openings change value');
  console.log('  dial vs base at band '+band+': '+changed+' of 40 openings change value; Hades wins '+hDelta+' / Zeus wins '+zDelta+' (change in count)');
}