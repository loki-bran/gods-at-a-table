#!/usr/bin/env node
/* Change a rule on a board that already has moves, without resetting it.
     node rule.js --band 6
   The board is defined as seed + moves + rule, so the new rule is applied by replaying
   that definition, not by editing the numbers under the log. Refuses if the replay
   cannot reproduce the seat order or the meter readings that the log implies.
*/
const fs=require("fs"), path=require("path");
const e=require("./engine.js"), cards=require("./cards.json");
const STATE="state/game-01.json", LOG="state/moves.json";

const args=process.argv.slice(2);
const flag=n=>{ const i=args.indexOf("--"+n); return i>=0?args[i+1]:null; };
const band=flag("band");
if(!band || !/^\d+$/.test(band)){
  console.error("usage: node rule.js --band N   (one number, 0..10)");
  process.exit(2);
}

const state=JSON.parse(fs.readFileSync(STATE,"utf8"));
const moves=fs.existsSync(LOG)?JSON.parse(fs.readFileSync(LOG,"utf8")):[];
const oldBand=(state.rule||{}).band;

const nextRule=Object.assign({},state.rule,{band:+band});
let cur=e.init(state.seed,cards,state.first,nextRule);
const rebuilt=[];
let bad=null;
for(const m of moves){
  if(cur.seat!==m.seat){ bad="move "+m.n+": log says "+m.seat+", board says "+cur.seat; break; }
  cur=e.move(cur,m.choice,cards,m.by);
  const last=cur.log[cur.log.length-1];
  rebuilt.push({n:last.n,seat:last.seat,by:last.by,choice:last.choice,card:last.card,event:last.event,note:m.note||null});
}
if(bad){ console.error("REFUSED   "+bad); process.exit(1); }
for(const m of e.METERS) if(cur.meters[m]!==state.meters[m]){
  console.error("REFUSED   replay gives "+m+" "+cur.meters[m]+", state says "+state.meters[m]);
  process.exit(1);
}

const oldFp=state.fp;
fs.writeFileSync(STATE,JSON.stringify(cur,null,1));
fs.writeFileSync(LOG,JSON.stringify(rebuilt,null,1));

console.log("band      "+oldBand+" -> "+cur.rule.band);
console.log("replayed  "+cur.turn+" move(s)");
console.log("meters    "+e.METERS.map(m=>m+" "+cur.meters[m]).join("  "));
console.log("score     Zeus "+cur.score.Zeus+"  Hades "+cur.score.Hades);
console.log("fp        "+oldFp+" -> "+cur.fp);