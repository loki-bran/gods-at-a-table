// The final-score distribution on optimal lines, and whether a clean reign decided the game.
//   node count_scores.js
// This is the evidence behind "the decided games are exactly the clean-reign games".
// If any game scored twice, one clean reign would not account for one decided game and
// the sentence would be wrong; the last line prints that count so it can fail.
const e=require("./engine.js"), cards=require("./cards.json");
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

for(const band of [6,7,8]){
  const dist={}; let cleanTotal=0, games=0, multi=0;
  for(let seed=1;seed<=40;seed++){
    MEMO.clear();
    let cur=e.init(seed*7919,cards,null,{band});
    value(cur);
    let cl=0;
    while(!cur.over){
      const a=["left","right"].map(c=>[c,e.move(cur,c,cards,"t")]);
      const pick=cur.seat==="Zeus"
        ? a.reduce((x,y)=>value(y[1])>=value(x[1])?y:x)
        : a.reduce((x,y)=>value(y[1])<=value(x[1])?y:x);
      const nx=pick[1];
      const le=nx.log[nx.log.length-1].event;
      if(le==="clean:Zeus"||le==="clean:Hades") cl++;
      cur=nx;
    }
    const k=cur.score.Hades+":"+cur.score.Zeus; // Hades:Zeus, the order solve_food.js prints
    dist[k]=(dist[k]||0)+1;
    cleanTotal+=cl; games++;
    if(cl>1) multi++;
  }
  const decided=40-(dist["0:0"]||0);
  console.log(`band ${band}: final scores (Hades:Zeus) ${JSON.stringify(dist)}`);
  console.log(`   clean reigns ${cleanTotal}   decided games ${decided}   games with 2+ clean reigns ${multi}`);
  console.log(`   one clean reign per decided game: ${cleanTotal===decided && multi===0}`);
}
