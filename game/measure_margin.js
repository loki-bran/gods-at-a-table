// The material margin under the shipped value, and the control that shows the number is
// the branch order, not the board.
//   node measure_margin.js
// value() is solve.js's value: score-only at every terminal. At band 6 most terminals are
// cards 0-0, so those leaves all tie at 0 and the branch reduce's comparison decides which
// line gets played. That comparison is an operator, not a measurement, so this prints both
// orders. The board statement that survives is in count_cards.js: own-meter headroom 10 vs 8.
const e=require("./engine.js"), cards=require("./cards.json");
const OWN={Zeus:["people","faith"],Hades:["food","coin"]};
const own=(st,g)=>OWN[g].reduce((t,m)=>t+st.meters[m],0);
const MEMO=new Map();

function value(st){
  const key=[st.seat,e.METERS.map(m=>st.meters[m]).join(","),
    st.queue.Zeus.join(",")+"/"+st.queue.Hades.join(","),
    st.armed.Zeus+st.armed.Hades,st.score.Zeus+","+st.score.Hades,
    st.over?st.over.kind+":"+st.over.loser:"-"].join("|");
  if(MEMO.has(key))return MEMO.get(key);
  let out;
  if(st.over){
    out = st.over.kind==="ruin"
      ? (st.over.loser==="Zeus"? -1000+st.score.Zeus-st.score.Hades : 1000+st.score.Zeus-st.score.Hades)
      : st.score.Zeus-st.score.Hades;
  } else {
    const v=["left","right"].map(c=>value(e.move(st,c,cards,"t")));
    out = st.seat==="Zeus"?Math.max(...v):Math.min(...v);
  }
  MEMO.set(key,out);return out;
}

// tie: which branch wins when two moves value equal. ">=" walks right, ">" walks left.
function play(seed,band,first,tie){
  MEMO.clear();
  let s=e.init(seed*7919,cards,first,{band});
  value(s);
  while(!s.over){
    const a=["left","right"].map(c=>[c,e.move(s,c,cards,"t")]);
    const rgt=tie===">=";
    const pick=s.seat==="Zeus"
      ? (rgt?a.reduce((x,y)=>value(y[1])>=value(x[1])?y:x):a.reduce((x,y)=>value(y[1])>value(x[1])?y:x))
      : (rgt?a.reduce((x,y)=>value(y[1])<=value(x[1])?y:x):a.reduce((x,y)=>value(y[1])<value(x[1])?y:x));
    s=pick[1];
  }
  return {m:own(s,"Hades")-own(s,"Zeus"), drawn:s.over.kind==="cards"&&s.score.Zeus===s.score.Hades&&s.score.Hades===0,
    final:s.over.kind==="cards"?s.score.Hades+":"+s.score.Zeus:s.over.kind};
}

function sweep(band,first,tie){
  const rows=[];
  for(let seed=1;seed<=40;seed++) rows.push(play(seed,band,first,tie));
  return rows;
}
const mean=a=>(a.reduce((x,y)=>x+y,0)/a.length);
const fmt=r=>{
  const m=r.map(x=>x.m);
  return `mean ${mean(m).toFixed(2)}  Hades ahead ${m.filter(x=>x>0).length}  Zeus ahead ${m.filter(x=>x<0).length}  level ${m.filter(x=>x===0).length}`;
};

console.log("Own-meter margin at the final node, 40 seeds, score-only value, first=Zeus");
const right={},left={};
for(const band of [6,7,8]){
  right[band]=sweep(band,"Zeus",">=");
  left[band]=sweep(band,"Zeus",">");
  console.log(`  band ${band}: ties->right ${fmt(right[band])}`);
}

console.log("\nControl that could fail: on an exact tie, walk the other branch.");
for(const band of [6,7,8]){
  console.log(`  band ${band}: ties->left  ${fmt(left[band])}`);
}
for(const band of [6,7,8]){
  const a=mean(right[band].map(x=>x.m)), b=mean(left[band].map(x=>x.m));
  console.log(`  band ${band}: sign flipped by the branch order: ${Math.sign(a)!==Math.sign(b)}`);
}

console.log("\nThe same openings, only the ones the shipped rule draws (cards 0-0):");
for(const band of [6,7,8]){
  const rows=right[band], d=rows.filter(r=>r.drawn);
  console.log(`  band ${band}: ${d.length} draws, ${fmt(d)}   (all 40: ${fmt(rows)})`);
}

const flipped=(a,b)=>Math.sign(mean(a.map(x=>x.m)))!==Math.sign(mean(b.map(x=>x.m)));
// The finals the two orders reach. If the operator were moving the outcomes, these would differ.
const hist=rows=>{const h={};for(const r of rows)h[r.final]=(h[r.final]||0)+1;return JSON.stringify(h);};
console.log("\nSame 40 openings, finals reached under each operator:");
for(const band of [6,7,8]){
  console.log(`  band ${band}: ties->right ${hist(right[band])}`);
  console.log(`  band ${band}: ties->left  ${hist(left[band])}`);
  console.log(`  band ${band}: same finals under both operators: ${hist(right[band])===hist(left[band])}`);
}

console.log("\nControl: flip the first seat, under both operators.");
for(const tie of [">=",">"]){
  const lbl=tie===">="?"ties->right":"ties->left ";
  for(const band of [6,8]){
    const a=sweep(band,"Zeus",tie), b=sweep(band,"Hades",tie);
    console.log(`  band ${band} ${lbl} first=Zeus:  ${fmt(a)}`);
    console.log(`  band ${band} ${lbl} first=Hades: ${fmt(b)}`);
    console.log(`  band ${band} ${lbl} sign flipped by the seat: ${flipped(a,b)}`);
  }
}
const combos=[];
for(const tie of [">=",">"]) for(const first of ["Zeus","Hades"]) combos.push(Math.sign(mean(sweep(6,first,tie).map(x=>x.m))));
console.log(`  band 6, four tie-order/seat combinations, Hades ahead in ${combos.filter(x=>x>0).length} of 4`);
