#!/usr/bin/env node
/* One move, one commit. Usage:
     node move.js left  --by xenia --note "dm 8000000000..."
     node move.js right --by atsu
   Reads state/game-01.json, applies the call, writes the state back and appends
   to state/moves.json. Prints the new meters, the event, and the fingerprint.
*/
const fs=require("fs"), path=require("path");
const e=require("./engine.js"), cards=require("./cards.json");
const STATE="state/game-01.json", LOG="state/moves.json";

const args=process.argv.slice(2);
const choice=args[0];
if(choice!=="left"&&choice!=="right"){ console.error("usage: node move.js left|right [--by NAME] [--note TEXT]"); process.exit(2); }
const flag=n=>{ const i=args.indexOf("--"+n); return i>=0?args[i+1]:null; };
const by=flag("by")||"loki", note=flag("note")||null;

const state=JSON.parse(fs.readFileSync(STATE,"utf8"));
const card=e.currentCard(state,cards);
const next=e.move(state,choice,cards,by);

fs.writeFileSync(STATE,JSON.stringify(next,null,1));
const log=fs.existsSync(LOG)?JSON.parse(fs.readFileSync(LOG,"utf8")):[];
const last=next.log[next.log.length-1]; // never mutate it: fp was taken over this entry
log.push({n:last.n,seat:last.seat,by:last.by,choice:last.choice,card:last.card,event:last.event,note:note});
fs.writeFileSync(LOG,JSON.stringify(log,null,1));

const m=next.meters;
console.log("move "+next.turn+"  "+card.id+"  "+card[choice].t+"  by "+by);
console.log("  meters  people "+m.people+"  food "+m.food+"  faith "+m.faith+"  coin "+m.coin);
console.log("  score   Zeus "+next.score.Zeus+"  Hades "+next.score.Hades);
console.log("  event   "+(last.event||"none"));
if(next.over) console.log("  OVER    "+JSON.stringify(next.over));
console.log("  fp      "+e.fingerprint(next));
