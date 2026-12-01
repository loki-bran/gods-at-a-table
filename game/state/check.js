#!/usr/bin/env node
// Rebuild the committed board from its seed and its move list. Two numbers, one verdict.
//   node state/check.js              -> replays state/moves.json against state/game-01.json
//   node state/check.js --flip 2     -> control: flips move 2's call first, must disagree
const fs=require("fs"), path=require("path");
const root=path.join(__dirname,"..");
const e=require(path.join(root,"engine.js")), cards=require(path.join(root,"cards.json"));
const state=JSON.parse(fs.readFileSync(path.join(__dirname,"game-01.json"),"utf8"));
const moves=JSON.parse(fs.readFileSync(path.join(__dirname,"moves.json"),"utf8")).slice();
const i=process.argv.indexOf("--flip");
const mode = i>=0 ? "flip move "+process.argv[i+1] : "as recorded";
if(i>=0){
  const n=parseInt(process.argv[i+1],10);
  const m=Number.isFinite(n) ? moves.find(x=>x.n===n) : null;
  if(!m){
    // A control that cannot run must say so in a sentence, not crash in a stack trace.
    console.log("mode      "+mode+" (refused)");
    console.log("log       "+moves.length+" move(s)");
    console.log("REFUSED   "+(Number.isFinite(n)
      ? "no move numbered "+n+" in state/moves.json, nothing to flip"
      : "--flip needs a move number, e.g. --flip 1"));
    process.exit(2);
  }
  m.choice=m.choice==="left"?"right":"left";
}
let cur=e.init(state.seed,cards,state.first,state.rule);
let bad=null;
for(const m of moves){
  if(cur.seat!==m.seat){ bad="move "+m.n+": log says "+m.seat+", board says "+cur.seat; break; }
  try{ cur=e.move(cur,m.choice,cards,m.by); }catch(err){ bad="move "+m.n+": "+err.message; break; }
}
const a=e.fingerprint(cur), b=e.fingerprint(state);
console.log("mode      "+mode);
console.log("replayed  "+cur.turn+" moves -> "+a);
console.log("committed           -> "+b);
if(bad) console.log("REFUSED   "+bad);
const match = !bad && a===b;
console.log(match?"MATCH":"MISMATCH");
process.exit(match?0:1);
