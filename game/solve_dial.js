// Atsu's edit, measured: hades-4 left becomes food +2 / people -2 instead of coin -2.
// The point of the change is that Hades stops paying for his scarce meter out of his own
// pair; the cost lands on Zeus's people instead. Conserved total stays 20.
//
// The first seat is a flag, and it defaults to both. A number measured from one chair is
// that chair's number, not the deck's (SEATS.md, and the same flag in solve_win.js/solve.js).
// Bands 4/5/6 are the default set: band 8 is where nothing scores on this deck, so a row
// there reads all draws and tells you about the instrument, not the card. `--bands 8` still
// prints it for anyone who wants the dead row on purpose.
// Usage: node solve_dial.js [--first Zeus|Hades|both] [--bands 4,5,6]
const e=require('./engine.js'), base=require('./cards.json');
const clone=o=>JSON.parse(JSON.stringify(o));
const args=process.argv.slice(2);
const flag=n=>{const i=args.indexOf('--'+n); return i>=0?args[i+1]:null;};
const FIRST=(flag('first')||'both').toLowerCase();
const SEATS=FIRST==='both'?['Zeus','Hades']:[FIRST==='hades'?'Hades':'Zeus'];
const BANDS=(flag('bands')||'4,5,6').split(',').map(Number);
if(!['both','zeus','hades'].includes(FIRST)||BANDS.some(isNaN)){
  console.error('usage: node solve_dial.js [--first Zeus|Hades|both] [--bands 4,5,6]'); process.exit(2);
}

// 'dial'   tax leaves Hades's pair: food +2 / people -2 (Atsu's edit)
// 'inside' the control: same food +2, only the payer changes, still inside Hades's pair
function cardsFor(mode){
  if(mode==='base') return base;
  const c=clone(base);
  c.find(x=>x.id==='hades-4').left.fx = mode==='dial' ? {food:2, people:-2} : {food:2, faith:-2};
  return c;
}

function run(cards, band, first){
  const memo=new Map();
  const keyOf=st=>[st.seat,e.METERS.map(m=>st.meters[m]).join(','),st.queue.Zeus.join(',')+'/'+st.queue.Hades.join(','),
    st.armed.Zeus+st.armed.Hades,st.score.Zeus+','+st.score.Hades,st.over?st.over.kind+':'+st.over.loser:':-'].join('|');
  function value(st){
    const k=keyOf(st); if(memo.has(k)) return memo.get(k);
    let out;
    if(st.over) out = e.outcomeValue(st);
    else { const vs=['left','right'].map(ch=>value(e.move(st,ch,cards,'t'))); out = st.seat==='Zeus'?Math.max(...vs):Math.min(...vs); }
    memo.set(k,out); return out;
  }
  const rows=[];
  for(let seed=1;seed<=40;seed++){
    memo.clear();
    const st=e.init(seed*7919,cards,first,{band});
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
    rows.push({seed,v,score:cur.score,over:cur.over.kind,turns:cur.turn,foodPeak,branch,first,
      clean:cur.score.Zeus+cur.score.Hades});
  }
  return rows;
}
function play(cards,band){ const o={}; for(const s of SEATS) o[s]=run(cards,band,s); o.all=SEATS.flatMap(s=>o[s]); return o; }

function line(label,rows){
  const n=rows.length;
  const z=rows.filter(r=>r.v>0).length,h=rows.filter(r=>r.v<0).length,d=rows.filter(r=>r.v===0).length;
  const clean=rows.reduce((t,r)=>t+r.clean,0);
  const gamesClean=rows.filter(r=>r.clean>0).length;
  const ruins=rows.filter(r=>r.over==='ruin').length;
  const h4l=rows.reduce((t,r)=>t+(r.branch['hades-4/left']||0),0);
  const fp=Math.min(...rows.map(r=>r.foodPeak))+'..'+Math.max(...rows.map(r=>r.foodPeak));
  const turns=Math.min(...rows.map(r=>r.turns))+'..'+Math.max(...rows.map(r=>r.turns));
  console.log(label.padEnd(20)+'Zeus '+z+'  Hades '+h+'  draw '+d+
    '  | clean reigns '+clean+' in '+gamesClean+'/'+n+' games  | ruins '+ruins+
    '  | food peak '+fp+'  | turns '+turns+'  | hades-4/left '+h4l);
  return rows;
}
const changed=(a,b)=>a.filter((r,i)=>r.v!==b[i].v).length;
const seatOf=(rows,s)=>rows.filter(r=>r.first===s);

console.log('first seats '+(SEATS.length>1?'Zeus + Hades (both chairs)':SEATS[0])+', 40 deals per chair; bands '+BANDS.join('/')+'.');
for(const band of BANDS){
  const base=play(cardsFor('base'),band), ins=play(cardsFor('inside'),band), dial=play(cardsFor('dial'),band);
  for(const s of SEATS) line('band '+band+' '+s+' base',base[s]);
  line('band '+band+' pooled base',base.all);
  line('band '+band+' pooled dial',dial.all);
  const n=base.all.length;
  console.log('  inside vs base at band '+band+': '+changed(base.all,ins.all)+' of '+n+' games change value');
  console.log('  dial vs base at band '+band+': '+changed(base.all,dial.all)+' of '+n+' games change value; Hades wins '+
    (dial.all.filter(r=>r.v<0).length-base.all.filter(r=>r.v<0).length)+' / Zeus wins '+
    (dial.all.filter(r=>r.v>0).length-base.all.filter(r=>r.v>0).length)+' (change in count)');
  if(SEATS.length>1){
    for(const s of SEATS) console.log('    '+s.padEnd(5)+'-first: dial vs base '+changed(base[s],dial[s])+' of 40 change value');
  }
}

// --swap: the same 40 deals played twice with the seats traded, which is the only
// format that can cancel a chair. v>0 is a Zeus win, v<0 a Hades win, 0 a draw.
// Each deal lands one of three ways for the player pair: split 1-1 (the chair gave
// nothing), swept 2-0 by one player (won from both chairs, so the chair gave
// nothing either), or left open by a draw. Printed per band.
if(args.includes('--swap')){
  for(const band of BANDS){
    if(SEATS.length<2){ console.log('band '+band+' swap: needs --first both'); continue; }
    const base=play(cardsFor('base'),band);
    const z=new Map(base.Zeus.map(r=>[r.seed,r])), h=new Map(base.Hades.map(r=>[r.seed,r]));
    let split=0,sweepZ=0,sweepH=0,open=0;
    for(const seed of z.keys()){
      const a=z.get(seed).v, b=h.get(seed).v;      // a: Zeus opens, b: Hades opens
      const w1=a>0?'Z':a<0?'H':'-', w2=b<0?'H':b>0?'Z':'-';
      if(w1==='-'||w2==='-') open++;
      else if(w1!==w2) split++;
      else if(w1==='Z') sweepZ++;
      else sweepH++;
    }
    console.log('band '+band+' swap over 40 deals: split '+split+'  Zeus 2-0 '+sweepZ+
      '  Hades 2-0 '+sweepH+'  draw in either game '+open);
  }
}
