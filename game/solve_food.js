// The two candidate answers to the food dump stat, measured over the same 40 openings.
//   A  make hades-4 left (food +2, coin -2) into food +2 for free. Breaks the conserved 20.
//   B  Hades plays two cards per move, so his six-card clock is three moves.
// Prints the rows the README quotes, plus how often Hades takes the branch A rewrites.
const e=require('./engine.js'), base=require('./cards.json');
const clone=o=>JSON.parse(JSON.stringify(o));

function cardsFor(mode){
  const c=clone(base);
  if(mode==='A') c.find(x=>x.id==='hades-4').left.fx={food:2};
  return c;
}
function run(mode){
  const cards=cardsFor(mode), dbl=(mode==='B');
  const memo=new Map();
  const keyOf=st=>[st.seat,e.METERS.map(m=>st.meters[m]).join(','),st.queue.Zeus.join(',')+'/'+st.queue.Hades.join(','),st.armed.Zeus+st.armed.Hades,st.over?st.over.kind+':'+st.over.loser:':-'].join('|');
  function hd(st,a,b){ const s1=e.move(st,a,cards,'t'); if(s1.over) return s1; const s2=clone(s1); s2.seat='Hades'; return e.move(s2,b,cards,'t'); }
  function value(st){
    const k=keyOf(st); if(memo.has(k)) return memo.get(k);
    let out;
    if(st.over){ out = st.over.kind==='ruin' ? (st.over.loser==='Zeus'?-1000:1000)+st.score.Zeus-st.score.Hades : st.score.Zeus-st.score.Hades; }
    else if(dbl && st.seat==='Hades'){ const vs=[]; for(const a of ['left','right']) for(const b of ['left','right']) vs.push(value(hd(st,a,b))); out=Math.min(...vs); }
    else { const vs=['left','right'].map(ch=>value(e.move(st,ch,cards,'t'))); out = st.seat==='Zeus'?Math.max(...vs):Math.min(...vs); }
    memo.set(k,out); return out;
  }
  const rows=[];
  for(let seed=1;seed<=40;seed++){
    memo.clear();
    const st=e.init(seed*7919,cards,null,{band:8, passOver:dbl});
    const v=value(st);
    let cur=st, ev={}, foodPeak=5;
    while(!cur.over){
      foodPeak=Math.max(foodPeak,cur.meters.food);
      let nx;
      if(dbl && cur.seat==='Hades'){
        let best=null;
        for(const a of ['left','right']) for(const b of ['left','right']){ const s=hd(cur,a,b); if(!best||value(s)<=value(best)) best=s; }
        nx=best;
      } else {
        const a=['left','right'].map(ch=>[ch,e.move(cur,ch,cards,'t')]);
        nx=(cur.seat==='Zeus'?a.reduce((x,y)=>value(y[1])>=value(x[1])?y:x):a.reduce((x,y)=>value(y[1])<=value(x[1])?y:x))[1];
        if(cur.seat==='Hades'){ const id=cur.queue.Hades[0], ch=cur.queue.Hades[0]&&nx.log[nx.log.length-1].choice; }
      }
      if(cur.seat==='Hades'){ const lg=nx.log.find(l=>l.seat==='Hades'&&l.n>=cur.turn); }
      const last=nx.log[nx.log.length-1]; if(last&&last.event){const k2=last.event.split(':')[0]; ev[k2]=(ev[k2]||0)+1;}
      cur=nx;
    }
    foodPeak=Math.max(foodPeak,cur.meters.food);
    // which branches did Hades's own moves take on this line?
    const taken=nx=>nx;
    const branch={};
    for(const l of cur.log) if(l.seat==='Hades') branch[l.card+'/'+l.choice]=(branch[l.card+'/'+l.choice]||0)+1;
    rows.push({seed,v,score:cur.score,turns:cur.turn,ev,foodPeak,branch,
      ruin: cur.over.kind==='ruin'?1:0, over: cur.over.kind});
  }
  return rows;
}
function row(label,rows){
  const z=rows.filter(r=>r.v>0).length,h=rows.filter(r=>r.v<0).length,d=rows.filter(r=>r.v===0).length;
  // the engine's own tally, not a count of log events: a two-card move can score twice
  const clean=rows.reduce((t,r)=>t+r.score.Zeus+r.score.Hades,0);
  const gamesClean=rows.filter(r=>r.score.Zeus+r.score.Hades>0).length;
  const fp=Math.min(...rows.map(r=>r.foodPeak))+".."+Math.max(...rows.map(r=>r.foodPeak));
  const turns=Math.min(...rows.map(r=>r.turns))+".."+Math.max(...rows.map(r=>r.turns));
  const h4l=rows.reduce((t,r)=>t+(r.branch['hades-4/left']||0),0);
  const ruins=rows.reduce((t,r)=>t+(r.ruin||0),0);
  const scores=rows.map(r=>r.score.Hades+":"+r.score.Zeus).filter((v,i,a)=>a.indexOf(v)===i).join(" ");
  console.log(label.padEnd(4),"Zeus "+z+"  Hades "+h+"  draw "+d+"  | clean reigns "+clean+" in "+gamesClean+"/40 games  | food peak "+fp+"  | turns "+turns+"  | ruins "+ruins+"  | hades-4/left "+h4l+"  | scores H:Z "+scores);
  return {z,h,d,clean,gamesClean,fp,turns,h4l,ruins};
}
const baseR=run('base'), a=run('A'), b=run('B');
const rb=row('base',baseR); const ra=row('A',a); const rbb=row('B',b);
const diffs=baseR.filter((r,i)=>r.v!==a[i].v).length;
console.log("A vs base: "+diffs+" of 40 openings change value; Hades takes hades-4/left "+ra.h4l+" times on optimal lines");
