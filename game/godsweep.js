#!/usr/bin/env node
/* Gods at a Table -- the six-god overlay, measured.
   Every one of the 64 god deals (each god card lands on exactly one table) x 40
   seeds, optimal play on both seats. Prints the split per seat and per deal size.

   The god effects below are the model this file measures. A different reading of
   the same cards gives different numbers, so the table prints with the output.

     node godsweep.js              the six-god sweep at band 6
     node godsweep.js --band 7
     node godsweep.js --control    no god cards; must print Zeus 3 / Hades 4 / draw 33

   Ending modes (--end):
     pinned    shipped core rule: both of a seat's meters at a wall (0 or 10). Default.
     fillzero  Xenia 2026-12-03 09:33: any own meter at 10 wins, any own meter at 0 loses.
               Fill is checked before zero, so one call that fills one meter and empties the
               other pays the fill. Both seats filling is unreachable (no god face raises a
               meter of each seat). Both zeroing is reachable and is the unruled branch:
               scored a draw by default, `--bothzero=causer` scores it a loss for the seat
               that made the call. See BOTHZERO below.

   fillzero rows measured 2026-12-03:
     control, 40 openings: Zeus 21 / Hades 19 / draw 0, mean 6.40 turns
                 (fill 30, zero 9, cards 1)
     64 deals x 1 seed:    Zeus 24 / Hades 34 / draw 6, mean 8.78 turns
                 (fill 39, zero 10, cards 15, god cards played 41.1%)
     The 40-seed table is about 11 minutes of compute and was not run.
*/
const e=require('./engine.js');
const CARDS=require('./cards.json');
const SEATS=['Zeus','Hades'], METERS=e.METERS, OWN=e.OWN;
const args=process.argv.slice(2);
const flag=n=>{const i=args.indexOf('--'+n);return i>=0?args[i+1]:null;};
const BAND=+(flag('band')||6);
const CONTROL=args.includes('--control');
const DUMP=args.includes('--dump'); // per-game rows, one line each: mask seed winner kind turns
// END = how a run finishes.
//   'pinned'   shipped rule: both of a seat's meters at a wall (0 or 10).
//   'fillzero' Xenia 2026-12-03 09:33: any own meter at 10 wins, any own meter at 0 loses.
const END=flag('end')||'pinned';
// BOTHZERO = what a call that empties both seats' own meters is worth.
//   'draw'   shipped rule: counted separately, scored 0. Not ruled on (12-03).
//   'causer' the seat that made the call loses, the other seat wins. Rationale:
//            fillzero already says emptying your own meter loses; if the mutual
//            case paid a draw, a seat that is losing on every line could buy
//            one by self-destructing on the same call as the other seat.
// Reachable: `--find bothzero --mask 37 --seed 2` walks 15 calls to one, ending
// on Hades' apollo right, which is the one face that moves a meter of each seat.
const BOTHZERO=flag('bothzero')||'draw';
const SEEDS=+(flag('seeds')||40);

const GODS=['apollo','hera','demeter','ares','hermes','chronos'];
const MODEL={
  apollo :"Zeus table: yes food+2, no people-1 food-1. Hades table: yes food-2, no people-1 food-1.",
  hera   :"Hades table: yes people+2, no nothing. Zeus table: people-1 on play, no makes it people-2.",
  demeter:"Zeus table: yes food+2, no nothing. Hades table: food-1 on play, no makes it food-2.",
  ares   :"yes: armor, every later loss reduced by 1. no: next people loss is 2 (Zeus table) or 3 (Hades table).",
  hermes :"+1 coin to the table it lands on, either answer. Coin is shared and Hades owns it.",
  chronos:"the holder skips its next turn. No skip if that was its last card.",
};

function shuffle(a,r){
  const b=a.slice();
  for(let i=b.length-1;i>0;i--){ const j=Math.floor(r()*(i+1)); [b[i],b[j]]=[b[j],b[i]]; }
  return b;
}
function popcount(x){ let n=0; while(x){ n+=x&1; x>>=1; } return n; }

// mask bit i = 1 -> god i lands on Hades, 0 -> Zeus.
function init(seed, mask){
  const r=e.rng(seed), r2=e.rng((seed^0x9e3779b9)>>>0);
  const q={};
  for(const g of SEATS) q[g]=shuffle(CARDS.filter(c=>c.god===g),r).map(c=>c.id);
  if(!CONTROL){
    GODS.forEach((name,i)=>{
      const seat = (mask>>i)&1 ? 'Hades' : 'Zeus';
      const at = Math.floor(r2()*(q[seat].length+1));
      q[seat].splice(at,0,'god:'+name);
    });
  }
  const meters={}; METERS.forEach(m=>{meters[m]=5;});
  return {
    seat:'Zeus', meters, queue:q,
    skip:{Zeus:false,Hades:false}, armor:{Zeus:false,Hades:false},
    pending:{Zeus:null,Hades:null}, armed:{Zeus:true,Hades:true},
    score:{Zeus:0,Hades:0}, over:null, turn:0,
  };
}

function godEffect(seat, god, choice){
  switch(god){
    case 'apollo':
      return seat==='Zeus'
        ? (choice==='left'?{fx:{food:2}}:{fx:{people:-1,food:-1}})
        : (choice==='left'?{fx:{food:-2}}:{fx:{people:-1,food:-1}});
    case 'hera':
      return seat==='Hades'
        ? (choice==='left'?{fx:{people:2}}:{fx:{}})
        : {fx:{people: choice==='left'?-1:-2}};
    case 'demeter':
      return seat==='Zeus'
        ? (choice==='left'?{fx:{food:2}}:{fx:{}})
        : {fx:{food: choice==='left'?-1:-2}};
    case 'ares':
      return choice==='left' ? {armor:true} : {pending: seat==='Zeus'?2:3};
    case 'hermes':
      return {fx:{coin:1}};
    case 'chronos':
      return {skip:true};
  }
  throw new Error('unknown god '+god);
}

function applyFX(st, seat, fx){
  for(const m in fx){
    let d=fx[m];
    if(d<0 && m==='people' && st.pending[seat]!=null){
      d=-st.pending[seat]; st.pending[seat]=null;        // Ares refusal replaces this loss
    } else if(d<0 && st.armor[seat]){
      d=d+1;                                              // Ares armor, floor at no loss
    }
    if(d!==0) st.meters[m]=Math.max(0,Math.min(10, st.meters[m]+d));
  }
}

function ownWin(st,g){
  const b=st.band||BAND;
  return OWN[g].every(m=>st.meters[m]>=b);
}

function endByCards(st){
  st.over={kind:'cards', loser:null, winner:
    st.score.Zeus===st.score.Hades?null:(st.score.Zeus>st.score.Hades?'Zeus':'Hades'),
    why:'deck empty, '+st.score.Zeus+'-'+st.score.Hades};
}

function advance(st){
  const other = st.seat==='Zeus'?'Hades':'Zeus';
  const order=[other, st.seat];
  for(let i=0;i<4;i++){
    for(const s of order){
      if(st.skip[s]){ st.skip[s]=false; continue; }      // Chronos: this seat loses the turn
      if(st.queue[s].length){ st.seat=s; return; }
    }
    if(!st.queue.Zeus.length && !st.queue.Hades.length){ endByCards(st); return; }
  }
  endByCards(st);
}

function step(st, choice){
  if(st.over) throw new Error('run already over');
  const seat=st.seat, id=st.queue[seat][0];
  if(!id) throw new Error('seat '+seat+' has no cards');
  const next=JSON.parse(JSON.stringify(st));
  const god = id.startsWith('god:') ? id.slice(4) : null;
  if(god){
    const g=godEffect(seat, god, choice);
    if(g.fx) applyFX(next, seat, g.fx);
    if(g.armor) next.armor[seat]=true;
    if(g.pending) next.pending[seat]=g.pending;
  } else {
    const card=CARDS.find(c=>c.id===id);
    applyFX(next, seat, card[choice].fx);
  }
  next.turn++;
  next.queue[seat]=next.queue[seat].slice(1);
  if(god && god==='chronos' && next.queue[seat].length) next.skip[seat]=true;

  let event=null;
  if(next.armed[seat] && ownWin(next,seat)){ next.score[seat]++; next.armed[seat]=false; event='clean:'+seat; }
  SEATS.forEach(s=>{ if(!ownWin(next,s)) next.armed[s]=true; });

  let ended=false;
  if(END==='fillzero'){
    const filled=SEATS.filter(s=>OWN[s].some(m=>next.meters[m]>=10));
    const zeroed=SEATS.filter(s=>OWN[s].some(m=>next.meters[m]===0));
    const whyOf=s=>OWN[s].map(m=>m+' '+next.meters[m]).join(', ');
    if(filled.length===1){
      next.over={kind:'fill', winner:filled[0], loser:filled[0]==='Zeus'?'Hades':'Zeus', why:whyOf(filled[0])};
      ended=true;
    } else if(filled.length===2){
      next.over={kind:'bothfill', winner:null, loser:null, why:whyOf('Zeus')+' / '+whyOf('Hades')};
      ended=true;
    } else if(zeroed.length===1){
      next.over={kind:'zero', loser:zeroed[0], winner:zeroed[0]==='Zeus'?'Hades':'Zeus', why:whyOf(zeroed[0])};
      ended=true;
    } else if(zeroed.length===2){
      next.over = BOTHZERO==='causer'
        ? {kind:'bothzero', loser:seat, winner:seat==='Zeus'?'Hades':'Zeus',
           why:'both zero, caused by '+seat+' / '+whyOf('Zeus')+' / '+whyOf('Hades')}
        : {kind:'bothzero', winner:null, loser:null, why:whyOf('Zeus')+' / '+whyOf('Hades')};
      ended=true;
    }
  }
  const pinned=s=>OWN[s].every(m=>next.meters[m]===0||next.meters[m]===10);
  const ruined=SEATS.filter(pinned);
  if(ended){
    /* over already set by the fillzero rule */
  } else if(END==='pinned' && ruined.length){
    const loser=ruined[0];
    next.over={kind:'ruin', loser, winner:SEATS.find(s=>s!==loser)||null,
      why:OWN[loser].map(m=>m+' '+next.meters[m]).join(', ')};
  } else if(!next.queue.Zeus.length && !next.queue.Hades.length){
    endByCards(next);
  } else {
    advance(next);
  }
  return next;
}

// Exact alpha-beta: the game is zero-sum and perfect-information, so this is the
// same value the full minimax gives, at a fraction of the nodes (18-card decks).
function ab(st, alpha, beta){
  if(st.over){
    if(st.over.loser){
      return (st.over.loser==='Zeus'?-1000:1000) + st.score.Zeus - st.score.Hades;
    }
    if(st.over.kind==='bothfill'||st.over.kind==='bothzero') return 0;
    return st.over.kind==='ruin'
      ? (st.over.loser==='Zeus'?-1000:1000) + st.score.Zeus - st.score.Hades
      : st.score.Zeus - st.score.Hades;
  }
  const zeus = st.seat==='Zeus';
  let v = zeus ? -Infinity : Infinity;
  for(const ch of ['left','right']){
    const child = step(st, ch);
    const cv = ab(child, alpha, beta);
    if(zeus){ if(cv>v) v=cv; if(v>alpha) alpha=v; }
    else    { if(cv<v) v=cv; if(v<beta)  beta=v;  }
    if(alpha>=beta) break;
  }
  return v;
}


if(args.includes('--debug')){
  const mask=+(flag('mask')||0), seed=+(flag('seed')||1);
  const st=init(seed*7919,mask);
  console.log('mask '+mask+' seed '+seed+'  hands Zeus '+st.queue.Zeus.length+' / Hades '+st.queue.Hades.length);
  let cur=st;
  while(!cur.over){
    const id=cur.queue[cur.seat][0];
    const a=['left','right'].map(ch=>[ch,step(cur,ch)]);
    const vals=a.map(([ch,c])=>[ch,c,ab(c,-Infinity,Infinity)]);
    const pick=cur.seat==='Zeus'?vals.reduce((x,y)=>y[2]>=x[2]?y:x):vals.reduce((x,y)=>y[2]<=x[2]?y:x);
    const n=pick[1];
    console.log(('t'+n.turn).padEnd(4)+cur.seat.padEnd(6)+pick[0].padEnd(6)+id.padEnd(12)+
      e.METERS.map(m=>m+' '+n.meters[m]).join(' ')+'  score '+n.score.Zeus+'-'+n.score.Hades+
      (n.over?'  OVER '+n.over.kind+(n.over.loser?':'+n.over.loser:'')+(n.over.winner?' ->'+n.over.winner:' winner none'):''));
    cur=n;
  }
  process.exit(0);
}
// --find <ending>: depth-first over every choice, print the first path that ends
// in that ending. Reachability is not answered by the sweep below: optimal play
// only shows the endings the two best lines produce, and a seat that is losing
// on every line has a reason to steer into a drawn branch.
if(args.includes('--find')){
  const want=flag('find');
  const mask=+(flag('mask')||0), seed=+(flag('seed')||1);
  const trace=[]; let found=null;
  const dfs=st=>{
    if(found) return;
    if(st.over){ if(st.over.kind===want) found=trace.slice(); return; }
    const seat=st.seat, id=st.queue[seat][0];
    for(const ch of ['left','right']){
      trace.push({seat, id, ch, turn:st.turn+1});
      dfs(step(st, ch));
      trace.pop();
      if(found) return;
    }
  };
  dfs(init(seed*7919, mask));
  if(!found){ console.log('no '+want+' ending from mask '+mask+' seed '+seed+' after full search'); process.exit(1); }
  console.log('first '+want+' ending, mask '+mask+' seed '+seed+', '+found.length+' calls:');
  console.log(found.map(t=>(t.seat==='Zeus'?'Z ':'H ')+t.id+' '+(t.ch==='left'?'L':'R')).join(', '));
  console.log('path string: '+found.map(t=>t.ch==='left'?'L':'R').join(''));
  process.exit(0);
}
// --path LRLR...: replay one named path and print its trace, so a path found by
// hand is a fixture someone else can rerun instead of a claim in a message.
if(args.includes('--path')){
  const p=flag('path').toUpperCase();
  const mask=+(flag('mask')||0), seed=+(flag('seed')||1);
  let cur=init(seed*7919, mask);
  for(let i=0;i<p.length;i++){
    if(cur.over){ console.log('path runs past the end: already over at call '+cur.turn+' ('+cur.over.kind+')'); process.exit(1); }
    const id=cur.queue[cur.seat][0];
    const n=step(cur, p[i]==='L'?'left':'right');
    console.log(('t'+n.turn).padEnd(4)+cur.seat.padEnd(6)+(p[i]==='L'?'left':'right').padEnd(6)+id.padEnd(12)+
      e.METERS.map(m=>m+' '+n.meters[m]).join(' ')+'  score '+n.score.Zeus+'-'+n.score.Hades+
      (n.over?'  OVER '+n.over.kind+(n.over.loser?':'+n.over.loser:'')+(n.over.winner?' ->'+n.over.winner:' winner none'):''));
    if(args.includes('--values')) console.log('     value '+ab(n,-Infinity,Infinity)+'  (positive = Zeus ahead)');
    cur=n;
  }
  process.exit(cur.over?0:1);
}
if(!CONTROL){
  console.log('god model (this is what the numbers below measure):');
  GODS.forEach(g=>console.log('  '+g.padEnd(8)+' '+MODEL[g]));
  console.log('  deal: each card lands on one table, mask 0..63, each mask equal weight');
  console.log('  hand sizes: 6+k for Hades, 12-k for Zeus, k = gods on Hades (band '+BAND+' scores)');
  if(END==='fillzero') console.log('  rule: fillzero, bothzero scored '+BOTHZERO+'\n');
}

const byK=Array.from({length:CONTROL?1:7},()=>({games:0,Z:0,H:0,D:0,ruinZ:0,ruinH:0,cards:0}));
const endSplit={fill:0,zero:0,bothfill:0,bothzero:0,ruin:0,cards:0};
let turnsSum=0, godsPlayed=0, godCardsTotal=0;
const totals={games:0,Z:0,H:0,D:0};
const t0=Date.now();
const rows=[];
for(let mask=0; mask<(CONTROL?1:64); mask++){
  const k=popcount(mask), bucket=byK[CONTROL?0:k];
  for(let seed=1; seed<=SEEDS; seed++){
    const st=init(seed*7919, mask);
    const v=ab(st, -Infinity, Infinity);
    let cur=st;
    while(!cur.over){
      const a=['left','right'].map(ch=>[ch,step(cur,ch)]);
      const vals=a.map(([ch,c])=>[ch,c,ab(c,-Infinity,Infinity)]);
      const pick = cur.seat==='Zeus'
        ? vals.reduce((x,y)=>y[2]>=x[2]?y:x)
        : vals.reduce((x,y)=>y[2]<=x[2]?y:x);
      cur=pick[1];
    }
    const res = v>0?'Z':v<0?'H':'D';
    bucket.games++; bucket[res]++;
    totals.games++; totals[res]++;
    if(cur.over.kind==='ruin'){ if(cur.over.loser==='Zeus') bucket.ruinZ++; else bucket.ruinH++; }
    if(cur.over.kind==='cards') bucket.cards++;
    if(endSplit[cur.over.kind]!=null) endSplit[cur.over.kind]++;
    if(DUMP) rows.push('GAME '+mask+' '+seed+' '+res+' '+cur.over.kind+' '+cur.turn);
    turnsSum+=cur.turn;
    // how many of the six god cards were actually reached before the run ended
    const gBefore=st.queue.Zeus.filter(x=>x.startsWith('god:')).length+st.queue.Hades.filter(x=>x.startsWith('god:')).length;
    const gAfter=cur.queue.Zeus.filter(x=>x.startsWith('god:')).length+cur.queue.Hades.filter(x=>x.startsWith('god:')).length;
    godsPlayed+=gBefore-gAfter;
    godCardsTotal+=CONTROL?0:6;
  }
}
const secs=((Date.now()-t0)/1000).toFixed(1);

function splitLine(tag){
  console.log(tag+' endings: fill '+endSplit.fill+' / zero '+endSplit.zero+
    ' / bothfill '+endSplit.bothfill+' / bothzero '+endSplit.bothzero+
    ' / ruin '+endSplit.ruin+' / cards '+endSplit.cards+
    '   mean turns '+(turnsSum/totals.games).toFixed(2)+
    (godCardsTotal?'   god cards played '+(100*godsPlayed/godCardsTotal).toFixed(1)+'%':''));
}
if(CONTROL){
  const b=byK[0];
  console.log('control, no god cards, end '+END+', '+b.games+' openings: Zeus '+b.Z+' / Hades '+b.H+' / draw '+b.D+'   ('+secs+'s)');
  splitLine('control');
  if(END==='pinned') console.log('expected from the published base: Zeus 3 / Hades 4 / draw 33');
  process.exit(END==='pinned' ? (b.Z===3&&b.H===4&&b.D===33?0:1) : 0);
}

console.log('all '+totals.games+' games: Zeus '+totals.Z+' / Hades '+totals.H+' / draw '+totals.D+'   ('+secs+'s)');
splitLine('all');
if(DUMP){ console.log(''); rows.forEach(r=>console.log(r)); }
console.log('');
console.log('k = gods on Hades | hands Z:H | games | Zeus / Hades / draw | share Z');
for(let k=0;k<=6;k++){
  const b=byK[k];
  if(!b.games) continue;
  console.log('  k='+k+' | '+(12-k)+':'+(6+k)+' | '+String(b.games).padStart(4)+
    ' | '+b.Z+' / '+b.H+' / '+b.D+' | '+(100*b.Z/b.games).toFixed(1)+'%');
}
console.log('');
console.log('endings: ruins Zeus '+byK.reduce((t,b)=>t+b.ruinZ,0)+
  ', ruins Hades '+byK.reduce((t,b)=>t+b.ruinH,0)+
  ', deck-empty '+byK.reduce((t,b)=>t+b.cards,0));