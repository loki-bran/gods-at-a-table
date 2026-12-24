// The material margin on optimal lines, and the control that could fail.
//   node measure_margin.js
// Value is score-only, exactly as solve.js ships it, so these ARE the shipped optimal
// lines. The margin printed is (Hades own meters) - (Zeus own meters) at the final node.
// A card-end 0-0 game hides that margin; this reads it anyway.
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

function line(band,first){
  MEMO.clear();
  let cur=e.init(1*7919,cards,first,{band}); // only used to warm the memo shape once
  return function(seed){
    MEMO.clear();
    let s=e.init(seed*7919,cards,first,{band});
    value(s);
    while(!s.over){
      const a=["left","right"].map(c=>[c,e.move(s,c,cards,"t")]);
      const pick=s.seat==="Zeus"
        ? a.reduce((x,y)=>value(y[1])>=value(x[1])?y:x)
        : a.reduce((x,y)=>value(y[1])<=value(x[1])?y:x);
      s=pick[1];
    }
    return own(s,"Hades")-own(s,"Zeus");
  };
}

function report(tag,band,first){
  const play=line(band,first);
  const m=[];
  for(let seed=1;seed<=40;seed++) m.push(play(seed));
  const mean=m.reduce((a,b)=>a+b,0)/40;
  const pos=m.filter(x=>x>0).length, neg=m.filter(x=>x<0).length, lvl=m.filter(x=>x===0).length;
  console.log(`${tag}  mean ${mean.toFixed(2)}  Hades ahead ${pos}  Zeus ahead ${neg}  level ${lvl}`);
  return {mean,pos,neg,lvl,m};
}

console.log("Own-meter margin at the final node, 40 seeds, shipped rule, first=Zeus");
report("  band 6:",6,"Zeus");
report("  band 7:",7,"Zeus");
report("  band 8:",8,"Zeus");

console.log("\nControl that could fail: flip the first seat. A seat artifact would flip the sign.");
const z6=report("  band 6 first=Zeus: ",6,"Zeus");
const h6=report("  band 6 first=Hades:",6,"Hades");
const z8=report("  band 8 first=Zeus: ",8,"Zeus");
const h8=report("  band 8 first=Hades:",8,"Hades");

// the control reads its own result and says whether it fired
const flipped=(a,b)=>Math.sign(a.mean)!==Math.sign(b.mean);
console.log(`\n  band 6 sign flipped by the seat: ${flipped(z6,h6)}`);
console.log(`  band 8 sign flipped by the seat: ${flipped(z8,h8)}`);
for(const [tag,a,b] of [["band 6",z6,h6],["band 8",z8,h8]]){
  const aheadIfFirstHades = b.pos, aheadIfFirstZeus = a.pos;
  console.log(`  ${tag}: Hades ahead ${aheadIfFirstZeus}/40 moving second, ${aheadIfFirstHades}/40 moving first`);
}
