#!/usr/bin/env node
// solve_rope counts the games Hades can lose by playing badly. It holds Zeus optimal, so it
// cannot see the games ZEUS loses by playing badly. This counts those: from a given board,
// for each of the seat-to-move's calls, walk every combination of the remaining calls in
// BOTH hands, with nobody playing well, and tally how the run ends.
// A call with zero Zeus-ruin lines is a call with no way to lose it wrong.
// Usage: node solve_risk.js [--band 6] [--moves N] [--state <board file>]
const fs=require('fs'), e=require('./engine.js'), cards=require('./cards.json');
const args=process.argv.slice(2);
const flag=n=>{const i=args.indexOf('--'+n); return i>=0?args[i+1]:null;};
const start=JSON.parse(fs.readFileSync(flag('state')||'state/game-01.json','utf8'));
const band=+(flag('band')||start.rule.band||8);
start.rule=Object.assign({},start.rule,{band});
const all=start.log&&start.log.length?start.log:JSON.parse(fs.readFileSync('state/moves.json','utf8'));
const moves=all.slice(0,+(flag('moves')||all.length));
const st=e.replay(JSON.parse(JSON.stringify(e.init(start.seed,cards,start.first,start.rule))),moves,cards);
const me=st.seat;

function walk(s,t){
  if(s.over){ t.n++; if(s.over.kind==='ruin'){ if(s.over.loser===me) t.ruinMe++; else t.ruinThem++; }
    else { if(s.over.winner===me) t.winMe++; else if(s.over.winner===null) t.draw++; else t.winThem++; }
    return; }
  for(const ch of ['left','right']) walk(e.move(s,ch,cards,'t'),t);
}
console.log("board   band "+band+"  turn "+st.turn+"  seat "+st.seat+"  meters "+e.METERS.map(m=>m+" "+st.meters[m]).join(', ')+"  fp "+st.fp);
const card=e.currentCard(st,cards);
console.log("card    "+card.id+"  "+JSON.stringify(card.left.fx)+" "+card.left.t+"  |  "+JSON.stringify(card.right.fx)+" "+card.right.t);
for(const ch of ['left','right']){
  const t={n:0,ruinMe:0,ruinThem:0,winMe:0,winThem:0,draw:0};
  const nx=e.move(st,ch,cards,'t');
  walk(nx,t);
  console.log("  "+ch.padEnd(5)+" -> meters "+e.METERS.map(m=>m+" "+nx.meters[m]).join(', ')+
    "   endings "+t.n+": "+me+" ruin "+t.ruinMe+", "+me+" win "+t.winMe+", draw "+t.draw+", other wins "+t.winThem+", other ruin "+t.ruinThem);
}
