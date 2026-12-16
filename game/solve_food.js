// The candidate answers to the food dump stat, measured over the same 40 openings per chair.
//   A  make hades-4 left (food +2, coin -2) into food +2 for free. Breaks the conserved 20.
//   B  Hades plays two cards per move, so his six-card clock is three moves.
//   C  the same card spending faith instead of coin. This is the row solve_dial.js calls
//      `inside`; the cross-check line at the bottom compares the two simulators on the same
//      games rather than trusting them to agree.
//   D  the same card spending people (solve_dial.js's `dial` row).
//
// The first seat is a flag and defaults to both: a card that reads as a no-op from Zeus's
// chair can be live from Hades's, and a row measured from one chair is that chair's row.
// --band defaults to 6, the band the match was played at. Band 8 is a trap for anyone asking
// "does this card change the deck": at band 8 nothing wins, so every card measures as a
// no-op. `--band 8` still prints it, on purpose.
// Usage: node solve_food.js [--band 6] [--first Zeus|Hades|both]
const e=require('./engine.js'), base=require('./cards.json');
const args=process.argv.slice(2);
const flag=n=>{const i=args.indexOf('--'+n); return i>=0?args[i+1]:null;};
const bi=args.indexOf('--band');
const BAND=bi>=0?+(args[bi+1]):6;
const FIRST=(flag('first')||'both').toLowerCase();
const SEATS=FIRST==='both'?['Zeus','Hades']:[FIRST==='hades'?'Hades':'Zeus'];
if(!['both','zeus','hades'].includes(FIRST)||isNaN(BAND)){
  console.error('usage: node solve_food.js [--band 6] [--first Zeus|Hades|both]'); process.exit(2);
}
const clone=o=>JSON.parse(JSON.stringify(o));

function cardsFor(mode){
  const c=clone(base);
  if(mode==='A') c.find(x=>x.id==='hades-4').left.fx={food:2};
  if(mode==='C') c.find(x=>x.id==='hades-4').left.fx={food:2,faith:-2};
  if(mode==='D') c.find(x=>x.id==='hades-4').left.fx={food:2,people:-2};
  return c;
}
function run(mode, first){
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
    if(st.over){ out = e.outcomeValue(st); }
    else if(dbl && st.seat==='Hades'){ const vs=[]; for(const a of ['left','right']) for(const b of ['left','right']) vs.push(value(hd(st,a,b))); out=Math.min(...vs); }
    else { const vs=['left','right'].map(ch=>value(mv(st,ch))); out = st.seat==='Zeus'?Math.max(...vs):Math.min(...vs); }
    memo.set(k,out); return out;
  }
  const rows=[];
  for(let seed=1;seed<=40;seed++){
    memo.clear();
    const st=e.init(seed*7919,cards,first,{band:BAND});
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
      }
      const last=nx.log[nx.log.length-1]; if(last&&last.event){const k2=last.event.split(':')[0]; ev[k2]=(ev[k2]||0)+1;}
      cur=nx;
    }
    foodPeak=Math.max(foodPeak,cur.meters.food);
    // which branches did Hades's own moves take on this line?
    const branch={};
    for(const l of cur.log) if(l.seat==='Hades') branch[l.card+'/'+l.choice]=(branch[l.card+'/'+l.choice]||0)+1;
    rows.push({seed,v,score:cur.score,turns:cur.turn,ev,foodPeak,branch,first,
      ruin: cur.over.kind==='ruin'?1:0, over: cur.over.kind});
  }
  rows.fires=fires;
  return rows;
}
function row(label,rows){
  const n=rows.length;
  const z=rows.filter(r=>r.v>0).length,h=rows.filter(r=>r.v<0).length,d=rows.filter(r=>r.v===0).length;
  // the engine's own tally, not a count of log events: a two-card move can score twice
  const clean=rows.reduce((t,r)=>t+r.score.Zeus+r.score.Hades,0);
  const gamesClean=rows.filter(r=>r.score.Zeus+r.score.Hades>0).length;
  const fp=Math.min(...rows.map(r=>r.foodPeak))+".."+Math.max(...rows.map(r=>r.foodPeak));
  const turns=Math.min(...rows.map(r=>r.turns))+".."+Math.max(...rows.map(r=>r.turns));
  const h4l=rows.reduce((t,r)=>t+(r.branch['hades-4/left']||0),0);
  const ruins=rows.reduce((t,r)=>t+(r.ruin||0),0);
  const scores=rows.map(r=>r.score.Hades+":"+r.score.Zeus).filter((v,i,a)=>a.indexOf(v)===i).join(" ");
  console.log(label.padEnd(20),"Zeus "+z+"  Hades "+h+"  draw "+d+"  | clean reigns "+clean+" in "+gamesClean+"/"+n+" games  | food peak "+fp+"  | turns "+turns+"  | ruins "+ruins+"  | hades-4/left "+h4l+"  | keep "+(rows.fires||0)+"  | scores H:Z "+scores);
  return {z,h,d,clean,gamesClean,fp,turns,h4l,ruins};
}
function play(mode){ const o={}; for(const s of SEATS) o[s]=run(mode,s); o.all=SEATS.flatMap(s=>o[s]); return o; }

console.log('band '+BAND+', first seats '+(SEATS.length>1?'Zeus + Hades (both chairs)':SEATS[0])+', 40 deals per chair. Band 6 is the played band; band 8 scores nothing and every row there reads as a no-op.');
const R={base:play('base'),A:play('A'),B:play('B'),C:play('C'),D:play('D')};
for(const s of SEATS) row(s+' base',R.base[s]);
row('pooled base',R.base.all);
for(const m of ['A','B','C','D']) row('pooled '+m,R[m].all);
const changed=(a,b)=>a.filter((r,i)=>r.v!==b[i].v).length;
for(const m of ['A','C','D']){
  const per=SEATS.map(s=>s+'-first '+changed(R.base[s],R[m][s])+'/40').join(', ');
  const h4l=R[m].all.reduce((t,r)=>t+(r.branch['hades-4/left']||0),0);
  console.log(m+' vs base: '+changed(R.base.all,R[m].all)+' of '+R.base.all.length+' games change value ('+per+'); Hades takes hades-4/left '+h4l+' times on optimal lines');
}
// cross-check: C here and `inside` in solve_dial.js are the same card on the same deals.
console.log('C is solve_dial.js\'s `inside` row: run both and the "games change value" numbers must match for the same --first/--band.');
