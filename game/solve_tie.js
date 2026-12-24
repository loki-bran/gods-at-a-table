// Does the deck's draw rate come from the tie rule, or from the board?
// One variable changes: how a deck-empty game with equal score is valued.
//   base : score difference (the rule as shipped)   -> equal score is a draw
//   ownsum: when the scores are equal, the seat with the higher total of its own
//           meters wins. Always zero-sum, because the four meters sum to 20 at every
//           node (init 5 each, every call is +2/-2), so Zeus own + Hades own = 20.
//           So this is not an extra point of contest: it scores progress toward the
//           win line that the band already sets, and ties again only if own sums are 10-10.
// Everything else is byte-identical to solve.js: same seeds, same memo keys, same move order.
const e=require('./engine.js'), cards=require('./cards.json');
const MEMO=new Map();
const OWNSUM = { Zeus:["people","faith"], Hades:["food","coin"] };

function ownSum(st,g){ return OWNSUM[g].reduce((t,m)=>t+st.meters[m],0); }

function value(st, tie){
  const seat=st.seat;
  const over = st.over ? st.over.kind+":"+st.over.loser : "-";
  const key = [seat, e.METERS.map(m=>st.meters[m]).join(","),
    st.queue.Zeus.join(",")+"/"+st.queue.Hades.join(","),
    st.armed.Zeus+st.armed.Hades, st.score.Zeus+","+st.score.Hades, over].join("|");
  if(MEMO.has(key)) return MEMO.get(key);
  let out;
  if(st.over){
    if(st.over.kind==="ruin"){
      out = st.over.loser==="Zeus" ? -1000 + st.score.Zeus - st.score.Hades
                                   :  1000 + st.score.Zeus - st.score.Hades;
    } else if(tie==="ownsum" && st.over.kind==="cards" && st.score.Zeus===st.score.Hades){
      // below: 0 means the own sums are also level, which really is a draw
      out = Math.sign(ownSum(st,"Zeus") - ownSum(st,"Hades"));
    } else {
      out = st.score.Zeus - st.score.Hades;
    }
  } else {
    const vals=["left","right"].map(ch=>value(e.move(st,ch,cards,"t"), tie));
    out = seat==="Zeus" ? Math.max(...vals) : Math.min(...vals);
  }
  MEMO.set(key,out);
  return out;
}

function sweep(band, tie){
  const rows=[];
  for(let seed=1;seed<=40;seed++){
    MEMO.clear();
    const st=e.init(seed*7919,cards,null,{band:band});
    const v=value(st, tie);
    let cur=st, ev={};
    while(!cur.over){
      const a=["left","right"].map(ch=>[ch,e.move(cur,ch,cards,"t")]);
      const pick = cur.seat==="Zeus"
        ? a.reduce((x,y)=>value(y[1],tie)>=value(x[1],tie)?y:x)
        : a.reduce((x,y)=>value(y[1],tie)<=value(x[1],tie)?y:x);
      const nx=pick[1];
      const le=nx.log[nx.log.length-1].event;
      if(le){ const k=le.split(":")[0]; ev[k]=(ev[k]||0)+1; }
      cur=nx;
    }
    rows.push({seed, v, score:cur.score, over:cur.over.kind, turns:cur.turn,
      own: ownSum(cur,"Zeus")+":"+ownSum(cur,"Hades")});
  }
  const z=rows.filter(r=>r.v>0).length, h=rows.filter(r=>r.v<0).length, d=rows.filter(r=>r.v===0).length;
  return {rows, z, h, d};
}

const band = +(process.argv[2]||6);
const base = sweep(band,"base"), tie = sweep(band,"ownsum");
const fmt=(t,r)=>`  ${t.padEnd(7)} Zeus ${r.z}  Hades ${r.h}  draw ${r.d}  of 40`;
console.log(`band ${band}+, same 40 seeds, one rule changed`);
console.log(fmt("base",base));
console.log(fmt("ownsum",tie));
console.log(`  draws ${base.d} -> ${tie.d}   (${base.d-tie.d} games decided)`);

// The control that can fail, and it must read its own terminal, not a value:
// the rule can only act on a game that ends kind=cards with equal scores. So count
// the decided games by (kind, level scores), and separate the ones the rule decided
// from the ones decided because optimal play changed shape and ended differently.
// Own sums come from the played line, so they are reported against that line's own
// terminal; a value of +-1 whose line ends elsewhere is not the tie rule acting.
let byCardsLevel=[], byCardsUnequal=0, byOther=[];
for(let i=0;i<40;i++){
  const b=base.rows[i], t=tie.rows[i];
  if(!(b.v===0 && t.v!==0)) continue;
  const [zs,hs]=t.own.split(":").map(Number);
  if(t.over==="cards" && zs===hs) byCardsLevel.push(t.seed);          // said decided, but level: a bug
  else if(t.over==="cards" && t.score.Zeus===t.score.Hades) byCardsUnequal++;
  else byOther.push(t.over+" "+t.score.Zeus+"-"+t.score.Hades+" own "+t.own);
}
const decided=byCardsLevel.length+byCardsUnequal+byOther.length;
console.log(`  games base drew and the tie sweep did not: ${decided}`);
console.log(`     decided by the tie rule itself (cards-end, level score, own sums unequal): ${byCardsUnequal}`);
console.log(`     decided by a different line (not the tie rule acting): ${byOther.length} ${byOther.slice(0,6).join("; ")}`);
console.log(`     decided with LEVEL own sums, which the rule cannot do: ${byCardsLevel.length}`);
// base draws all end on cards with 0-0, or the tie rule could not be what is moving them
const baseDrawCards=base.rows.filter(r=>r.v===0&&r.over==="cards"&&r.score.Zeus===r.score.Hades).length;
console.log(`  base draws that ended cards 0-0: ${baseDrawCards} of ${base.d}`);
