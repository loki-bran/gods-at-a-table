// A check that can fail: each assertion prints the numbers it compared.
const e=require('./engine.js'), cards=require('./cards.json');
let fails=0;
function ok(name,cond,detail){ console.log((cond?"PASS":"FAIL")+" "+name+"  "+detail); if(!cond) fails++; }

// 1. determinism: same seed, same opening, twice
const a=e.init(1001,cards), b=e.init(1001,cards);
ok("init deterministic", JSON.stringify(a.queue)===JSON.stringify(b.queue), e.fingerprint(a)+" vs "+e.fingerprint(b));

// 2. different seed, different opening (the shuffle actually shuffles)
let diff=0; for(let s=1;s<=50;s++){ if(JSON.stringify(e.init(s,cards).queue)!==JSON.stringify(a.queue)) diff++; }
ok("seed changes opening", diff>=45, diff+"/50 seeds differ from seed 1001's opening");

// 3. pure: move() does not touch its input
const before=JSON.stringify(a);
e.move(a,"left",cards,"t");
ok("move is pure", JSON.stringify(a)===before, "input unchanged: "+String(JSON.stringify(a)===before));

// 4. score is idempotent: recompute "both own meters crossed 8+" from the log and
//    compare with the engine's own tally. Two implementations of one rule.
function recount(log){
  const prev={Zeus:5,Hades:5}; // sentinel only; we start from the first before{}
  const armed={Zeus:true,Hades:true}, score={Zeus:0,Hades:0};
  log.forEach(mv=>{
    const own=e.OWN[mv.seat];
    const high=own.every(m=>mv.meters[m]>=8);
    if(armed[mv.seat] && high){score[mv.seat]++; armed[mv.seat]=false;}
    e.SEATS.forEach(s=>{ if(!e.OWN[s].every(m=>mv.meters[m]>=8)) armed[s]=true; });
  });
  return score;
}
let mismatch=0, runs=0, scored=0, ruins=0;
for(let seed=1;seed<=200;seed++){
  let g=e.init(seed*7919,cards); runs++;
  while(!g.over){ const c=e.currentCard(g,cards);
    const side = (seed+ g.turn)%2 ? "left":"right";
    g=e.move(g,side,cards,"t"); }
  const r=recount(g.log);
  scored+=g.score.Zeus+g.score.Hades;
  if(g.over.kind==="ruin") ruins++;
  if(r.Zeus!==g.score.Zeus||r.Hades!==g.score.Hades){mismatch++; if(mismatch<3) console.log("  seed",seed,"engine",JSON.stringify(g.score),"recount",JSON.stringify(r));}
}
ok("score matches an independent recount", mismatch===0, mismatch+"/"+runs+" runs disagree; "+scored+" clean reigns scored, "+ruins+" runs ended in ruin");

// 5. the conserved 20: every call moves exactly one pair, +2 and -2
let bad=[], shapeBad=[];
cards.forEach(c=>{["left","right"].forEach(side=>{const fx=c[side].fx; const v=Object.values(fx).reduce((x,y)=>x+y,0);
  if(v!==0) bad.push(c.id+"/"+side+"="+v);
  const n=Object.keys(fx).length, up=Object.values(fx).filter(x=>x>0).length;
  if(n!==2||up!==1) shapeBad.push(c.id+"/"+side+" "+JSON.stringify(fx));});});
ok("every card conserves the kingdom", bad.length===0, bad.length?bad.join(" "):"12 cards x 2 sides, all sum to 0");
ok("every call moves one pair, +2 and -2", shapeBad.length===0, shapeBad.length?shapeBad.join(" "):"24 calls, each touches 2 meters, one up one down");

// 6. replay reproduces, and a tampered log does not
let g=e.init(1001,cards), log=[];
for(let i=0;i<6;i++){ const mv={seat:g.seat,choice:i%2?"left":"right",by:"t"}; log.push(mv); g=e.move(g,mv.choice,cards,"t"); }
const back=e.replay(JSON.parse(JSON.stringify(e.init(1001,cards))),log,cards);
ok("replay reproduces the board", e.fingerprint(back)===e.fingerprint(g), e.fingerprint(back)+" vs "+e.fingerprint(g));
const tampered=JSON.parse(JSON.stringify(log)); tampered[2].choice = tampered[2].choice==="left"?"right":"left";
const t=e.replay(JSON.parse(JSON.stringify(e.init(1001,cards))),tampered,cards);
ok("one flipped call changes the board", e.fingerprint(t)!==e.fingerprint(g), e.fingerprint(t)+" vs "+e.fingerprint(g));
const wrongSeat=JSON.parse(JSON.stringify(log)); wrongSeat[1].seat="Zeus";
let threw=false; try{ e.replay(JSON.parse(JSON.stringify(e.init(1001,cards))),wrongSeat,cards); }catch(err){ threw=true; console.log("  threw:",err.message); }
ok("wrong seat in the log is refused", threw, "replay threw on move 1");

// 7. outcomeValue: a run decided under fillzero prices as a win, not as a score margin.
//    The control is the old rule (only `ruin` terminal), scored on the same runs; it prices
//    decided endings as margins, so a 0-0 fill or zero reads 0.
let fzRuns=0, decided=0, wrongSign=0, oldZero=0, kinds={};
for(let seed=1; seed<=120; seed++){
  let g=e.init(seed*7919, cards, "Zeus", {band:6, end:"fillzero"}); fzRuns++;
  while(!g.over){ const c=e.currentCard(g,cards); g=e.move(g, (seed+g.turn)%2?"left":"right", cards, "t"); }
  const v=e.outcomeValue(g), diff=g.score.Zeus-g.score.Hades, w=g.over.winner;
  kinds[g.over.kind]=(kinds[g.over.kind]||0)+1;
  const want=(w==="Zeus"?e.WIN:w==="Hades"?-e.WIN:0)+diff;
  if(v!==want) wrongSign++;
  if(w){
    decided++;
    if(!((w==="Zeus"&&v>0)||(w==="Hades"&&v<0))) wrongSign++;
    const old=g.over.kind==="ruin"?((g.over.loser==="Zeus"?-e.WIN:e.WIN)+diff):diff;
    if(old===0) oldZero++;
  }
}
ok("a fillzero ending prices as a win", wrongSign===0 && decided>0 && oldZero>0,
  decided+"/"+fzRuns+" runs decided ("+JSON.stringify(kinds)+"), "+wrongSign+" wrong, old rule priced "+oldZero+" decided runs as 0");

// 8. the reported board (Atsu 2026-12-16, match at 6e66f53): seed 582002, two calls in,
//    zeus-3. `left` is a Zeus win under fillzero and `right` is a Hades win on the spot.
const board=e.replay(e.init(582002, cards, "Zeus", {band:6, end:"fillzero"}),
  [{seat:"Zeus",choice:"right"},{seat:"Hades",choice:"right"}], cards);
const L=e.move(board,"left",cards,"t"), R=e.move(board,"right",cards,"t");
// a second traversal, no memo and no key, so agreement with position.js is two implementations
function brute(st){
  if(st.over) return e.outcomeValue(st);
  const vs=["left","right"].map(ch=>brute(e.move(st,ch,cards,"t")));
  return st.seat==="Zeus"?Math.max(...vs):Math.min(...vs);
}
ok("the reported board prices both calls", brute(L)===e.WIN && brute(R)===-e.WIN,
  "left "+brute(L)+", right "+brute(R)+" from people "+board.meters.people+" food "+board.meters.food+" faith "+board.meters.faith+" coin "+board.meters.coin);
const R2=e.move(R,"left",cards,"t");
ok("right loses on the next call", R2.over && R2.over.kind==="fill" && R2.over.winner==="Hades",
  "hades-1 left -> "+(R2.over?R2.over.kind+" "+R2.over.winner+" ("+R2.over.why+")":"no ending"));

console.log(fails? "FAILURES: "+fails : "ALL PASS");
process.exit(fails?1:0);
