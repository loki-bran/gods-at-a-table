#!/usr/bin/env node
/* Open a fresh board for a chosen first seat.
     node newgame.js --first Hades --seed 20261202
     node newgame.js --end fillzero      open under the fillzero ending rule
   Writes state/game-01.json and prints the seed, the first card, both queues and
   the opening fingerprint. It refuses to touch a board that already has moves in
   the log unless you pass --force, so a re-seat cannot eat a played game quietly.
*/
const fs=require("fs"), path=require("path");
const e=require("./engine.js"), cards=require("./cards.json");
const STATE=path.join(__dirname,"state","game-01.json");
const LOG=path.join(__dirname,"state","moves.json");

const args=process.argv.slice(2);
const flag=n=>{ const i=args.indexOf("--"+n); return i>=0?args[i+1]:null; };
const first=(flag("first")||"Zeus");
const seed=parseInt(flag("seed")||"20261202",10);
const band=parseInt(flag("band")||"8",10);
const ending=flag("end")||null;
const force=args.includes("--force");

if(!e.SEATS.includes(first)){ console.error("usage: node newgame.js --first Zeus|Hades [--seed N] [--band N] [--force]"); process.exit(2); }
if(!Number.isFinite(seed)||!Number.isFinite(band)){ console.error("--seed and --band take integers"); process.exit(2); }

const played=fs.existsSync(LOG)?JSON.parse(fs.readFileSync(LOG,"utf8")).length:0;
if(played>0 && !force){
  console.error("refused: state/moves.json already holds "+played+" move(s). A re-seat would orphan them; pass --force to overwrite the board anyway.");
  process.exit(2);
}

const rule={band:band}; if(ending) rule.end=ending;
const a=e.init(seed,cards,first,rule);
const b=e.init(seed,cards,first,rule);
if(a.fp!==b.fp){ console.error("refused: the same seed produced two openings ("+a.fp+" vs "+b.fp+")"); process.exit(1); }

fs.writeFileSync(STATE,JSON.stringify(a,null,1));
if(played>0) fs.writeFileSync(LOG,"[]\n");

const top=g=>a.queue[g].slice(0,2).join(" then ");
console.log("opened      seed "+seed+"  first "+first+"  band "+band+"+"+(ending?"  end "+ending:""));
console.log("  on table  "+a.queue[first][0]+"  ("+first+" to call)");
console.log("  queue     Zeus  "+top("Zeus"));
console.log("            Hades "+top("Hades"));
console.log("  fp        "+a.fp);
console.log("  wrote     state/game-01.json"+(played>0?" and cleared state/moves.json ("+played+" moves dropped)":""));