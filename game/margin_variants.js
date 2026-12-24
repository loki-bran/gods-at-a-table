// Four readings of "an own-meter margin on tiebreak-optimal lines", printed so a quoted
// row can be checked instead of believed.
//   node margin_variants.js
//
// Why this file exists: in a DM on 2026-12-24 I quoted an own-magnitude tiebreak reading
// "3.60 / 3.33 / 3.85" at bands 6/7/8 without naming the rule behind it. Three readings I
// could have meant are A, B and C below; none of them prints that row, and the row was
// withdrawn. Atsu then found a fourth: score on non-tied endings, own meters only where the
// score ties (cards 0-0, level score). That is D, and D prints the row to the hundredth,
// every band. So the row was not invented, it was a rule I kept in my head and never wrote
// down. D is now a named variant here and the check names it.
//
// None of these is a measurement of the deck. Each one defines a new value function, so the
// quantity printed is whatever that operator was told to optimise, or the residue of it.
// The lesson is not "D is the true margin": D is defensible and still an operator, and the
// three disagree with it. A margin row quoted without its operator is not evidence either
// way. DRAWS-2026-12-24.md section 4 is the operator-free statement: headroom 10 vs 8.
const e=require("./engine.js"), cards=require("./cards.json");
const OWN={Zeus:["people","faith"],Hades:["food","coin"]};
const own=(st,g)=>OWN[g].reduce((t,m)=>t+st.meters[m],0);
const diff=st=>own(st,"Hades")-own(st,"Zeus");
const MEMO=new Map();

function key(st){
  return [st.seat,e.METERS.map(m=>st.meters[m]).join(","),
    st.queue.Zeus.join(",")+"/"+st.queue.Hades.join(","),
    st.armed.Zeus+st.armed.Hades,st.score.Zeus+","+st.score.Hades,
    st.over?st.over.kind+":"+st.over.loser:"-"].join("|");
}

// A: own-pair only. Terminal value is the own-meter difference, ruins included.
function valueOwn(st){
  if(MEMO.has(key(st)))return MEMO.get(key(st));
  let out;
  if(st.over) out=diff(st);
  else {
    const v=["left","right"].map(c=>valueOwn(e.move(st,c,cards,"t")));
    out=st.seat==="Hades"?Math.max(...v):Math.min(...v);
  }
  MEMO.set(key(st),out);return out;
}

// B: score first, own meters as the tiebreak. Ruin priced like solve.js, then scaled.
function valueLex(st){
  if(MEMO.has(key(st)))return MEMO.get(key(st));
  let out;
  if(st.over){
    const sc=st.over.kind==="ruin"
      ? (st.over.loser==="Zeus"?1:-1)
      : st.score.Hades-st.score.Zeus;
    out=sc*1000+diff(st);
  } else {
    const v=["left","right"].map(c=>valueLex(e.move(st,c,cards,"t")));
    out=st.seat==="Hades"?Math.max(...v):Math.min(...v);
  }
  MEMO.set(key(st),out);return out;
}

// C: solve_tie.js's ownsum terminal (sign of the own sums at cards-level), in Hades'
// perspective so it shares A and B's convention: Hades maximises, Zeus minimises.
function valueOwnsum(st){
  if(MEMO.has(key(st)))return MEMO.get(key(st));
  let out;
  if(st.over){
    if(st.over.kind==="ruin") out=st.over.loser==="Zeus"?1000+st.score.Hades-st.score.Zeus:-1000+st.score.Hades-st.score.Zeus;
    else if(st.over.kind==="cards"&&st.score.Zeus===st.score.Hades) out=Math.sign(diff(st));
    else out=st.score.Hades-st.score.Zeus;
  } else {
    const v=["left","right"].map(c=>valueOwnsum(e.move(st,c,cards,"t")));
    out=st.seat==="Hades"?Math.max(...v):Math.min(...v);
  }
  MEMO.set(key(st),out);return out;
}

// D: score decides non-tied endings, own meters decide only where the score ties, ruins
// priced like B so a ruin outranks any cards ending. Atsu's reading, 2026-12-24.
function valueTieOnly(st){
  if(MEMO.has(key(st)))return MEMO.get(key(st));
  let out;
  if(st.over){
    if(st.over.kind==="ruin") out=(st.over.loser==="Zeus"?1:-1)*1000+st.score.Hades-st.score.Zeus;
    else if(st.score.Zeus===st.score.Hades) out=diff(st);
    else out=st.score.Hades-st.score.Zeus;
  } else {
    const v=["left","right"].map(c=>valueTieOnly(e.move(st,c,cards,"t")));
    out=st.seat==="Hades"?Math.max(...v):Math.min(...v);
  }
  MEMO.set(key(st),out);return out;
}

// Both ties walked left: the first branch that matches the extremum wins.
function play(seed,band,val){
  MEMO.clear();
  let s=e.init(seed*7919,cards,"Zeus",{band});
  val(s);
  while(!s.over){
    const a=["left","right"].map(c=>[c,e.move(s,c,cards,"t")]);
    const pick=s.seat==="Hades"
      ? a.reduce((x,y)=>val(y[1])>val(x[1])?y:x)
      : a.reduce((x,y)=>val(y[1])<val(x[1])?y:x);
    s=pick[1];
  }
  return diff(s);
}
const mean=a=>a.reduce((x,y)=>x+y,0)/a.length;
const row=(band,val)=>{
  const m=[];for(let seed=1;seed<=40;seed++)m.push(play(seed,band,val));
  return {m:mean(m).toFixed(2),
    line:`band ${band}: mean ${mean(m).toFixed(2)}  Hades ahead ${m.filter(x=>x>0).length}  Zeus ahead ${m.filter(x=>x<0).length}  level ${m.filter(x=>x===0).length}`};
};
const QUOTED=["3.60","3.33","3.85"];

console.log("Own-meter difference at the final node, 40 seeds, first=Zeus, ties walked left.");
const variants=[["A. own-pair only as the value (ruins included):",valueOwn],
  ["B. score first, own meters as the tiebreak, at every ending:",valueLex],
  ["C. solve_tie's ownsum terminal as the value:",valueOwnsum],
  ["D. score on non-tied endings, own meters only on a tied score:",valueTieOnly]];
const triples=[];
for(const [label,val] of variants){
  console.log(label);
  const rs=[6,7,8].map(b=>row(b,val));
  rs.forEach(r=>console.log("  "+r.line));
  triples.push(rs.map(r=>r.m));
}

// The check this file exists for, and it can fail: it names every variant that reproduces
// the quoted triple. As of 2026-12-24 that is D alone, which is why the row is attributed
// to D rather than retracted. If a later edit to the engine or the deck moves D off the
// row, this line goes red in words and the note has to be rewritten again.
const hits=variants.filter((v,i)=>triples[i].join(" / ")===QUOTED.join(" / ")).map(v=>v[0][0]);
console.log(`\nQuoted in the 12-24 DM: ${QUOTED.join(" / ")}`);
console.log(`  variants on this tree that reproduce it: ${hits.length===0?"none":hits.join(",")}`);
if(hits.length!==1||hits[0]!=="D"){
  console.log("  note says D and only D; this output disagrees with the note");
}
console.log("A row is worth what its operator is worth; name the operator or it is not evidence.");
