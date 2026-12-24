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
               other pays the fill. Both seats filling, or both zeroing, on the same call is
               counted separately and scored a draw: that case is not yet ruled on.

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
// END = how a run finishes.
//   'pinned'   shipped rule: both of a seat's meters at a wall (0 or 10).
//   'fillzero' Xenia 2026-12-03 09:33: any own meter at 10 wins, any own meter at 0 loses.
const END=process.env.END||flag("end")||"pinned";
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
      next.over={kind:'bothzero', winner:null, loser:null, why:whyOf('Zeus')+' / '+whyOf('Hades')};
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
    if(st.over.kind==='fill'||st.over.kind==='zero'){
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




// ---- leaf comparison on one seed ----
function leafMode(st,mode){const k=st.over.kind;
 const sign=(k==='fill'||k==='zero'||k==='ruin')?(st.over.loser==='Zeus'?-1:1):0;
 if(k==='bothfill'||k==='bothzero')return 0;
 return mode==='winner'?sign:sign*1000+st.score.Zeus-st.score.Hades;}
function mm(st,mode){ if(st.over)return leafMode(st,mode); const z=st.seat==='Zeus'; let v=z?-Infinity:Infinity;
 for(const ch of ['left','right']){const cv=mm(step(st,ch),mode); if(z){if(cv>v)v=cv;}else{if(cv<v)v=cv;}}
 return v;}
const st0=init(20261210,0);
console.log('first seat', st0.seat, 'first card', st0.queue[st0.seat][0]);
for(const mode of ['winner','score']){
  console.log(mode.padEnd(7),'left',mm(step(st0,'left'),mode),' right',mm(step(st0,'right'),mode));
}
