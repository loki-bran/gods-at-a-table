// The candidate answers to the food dump stat, measured over the same 40 openings.
//   A  make hades-4 left (food +2, coin -2) into food +2 for free. Breaks the conserved 20.
//   B  Hades plays two cards per move, so his six-card clock is three moves.
//   C  the same card spending faith instead of coin. This is the row solve_dial.js calls
//      `inside`; two separate simulators print the same 9 of 40 at band 6, which is the check.
//   D  the same card spending people (solve_dial.js's `dial` row).
// --band defaults to 8, the band the food test was written at. That default is a trap for
// anyone asking "does this card change the deck": at band 8 nothing wins, so every card
// measures as a no-op. The card test belongs at --band 6, where the match was played.
const e=require('./engine.js'), base=require('./cards.json');
const args=process.argv.slice(2), bi=args.indexOf('--band');
const BAND=bi>=0?+(args[bi+1]):8;
const clone=o=>JSON.parse(JSON.stringify(o));

function cardsFor(mode){
  const c=clone(base);
  if(mode==='A') c.find(x=>x.id==='hades-4').left.fx={food:2};
  if(mode==='C') c.find(x=>x.id==='hades-4').left.fx={food:2,faith:-2};
  if(mode==='D') c.find(x=>x.id==='hades-4').left.fx={food:2,people:-2};
  return c;
}
function run(mode){
  const cards=cardsFor(mode), dbl=(mode==='B');
  const memo=new Map();
  const keyOf=st=>[st.seat,e.METERS.map(m=>st.meters[m]).join(','),st.queue.Zeus.join(',')+'/'+st.queue.Hades.join(','),st.armed.Zeus+st.armed.Hades,st.score.Zeus+','+st.score.Hades,st.over?st.over.kind+':'+st.over.loser:':-'].join('|');
  // B burns Hades' clock twice as fast, so his deck empties while Zeus still holds cards. The
  // shipped engine alternates and would ask the empty seat for a card, so this variant -- the
  // one that creates the asymmetry -- owns the ruling: the seat with cards keeps playing.
  let fires=0;
  const keep=st=>{ if(st&&!st.over&&!st.queue[st.seat].length){
      const o=st.seat==='Zeus'?'Hades':'Zeus'; if(st.queue[o].length){ st.seat=o; fires++; } } return st; };
  const mv=(st,ch)=>keep(e.move(st,ch,cards,'t'));
  function hd(st,a,b){ const s1=mv(st,a); if(s1.over) return s1; const s2=clone(s1); s2.seat='Hades'; return mv(s2,b); }
  function value(st){
    const k=keyOf(st); if(memo.has(k)) return memo.get(k);
    let out;
    if(st.over){ out = st.over.kind==='ruin' ? (st.over.loser==='Zeus'?-1000:1000)+st.score.Zeus-st.score.Hades : st.score.Zeus-st.score.Hades; }
    else if(dbl && st.seat==='Hades'){ const vs=[]; for(const a of ['left','right']) for(const b of ['left','right']) vs.push(value(hd(st,a,b))); out=Math.min(...vs); }
    else { const vs=['left','right'].map(ch=>value(mv(st,ch))); out = st.seat==='Zeus'?Math.max(...vs):Math.min(...vs); }
    memo.set(k,out); return out;
  }
  const rows=[];
  for(let seed=1;seed<=40;seed++){
    memo.clear();
    const st=e.init(seed*7919,cards,"Zeus",{band:BAND});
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
        const a=['left','right'].map(ch=>[ch,mv(cur,ch)]);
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
  rows.fires=fires;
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
  console.log(label.padEnd(4),"Zeus "+z+"  Hades "+h+"  draw "+d+"  | clean reigns "+clean+" in "+gamesClean+"/40 games  | food peak "+fp+"  | turns "+turns+"  | ruins "+ruins+"  | hades-4/left "+h4l+"  | keep "+rows.fires+"  | scores H:Z "+scores);
  return {z,h,d,clean,gamesClean,fp,turns,h4l,ruins};
}
console.log('first seat Zeus only: this script does not yet deal both chairs (solve_win.js and solve.js do)');
const baseR=run('base'), a=run('A'), b=run('B'), c=run('C'), d=run('D');
row('base',baseR); const ra=row('A',a); row('B',b); row('C',c); row('D',d);
for(const [n,rs] of [['A',a],['C',c],['D',d]]){
  const diff=baseR.filter((r,i)=>r.v!==rs[i].v).length;
  const h4l=rs.reduce((t,r)=>t+(r.branch['hades-4/left']||0),0);
  console.log(n+" vs base: "+diff+" of 40 openings change value; Hades takes hades-4/left "+h4l+" times on optimal lines");
}
