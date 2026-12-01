// Single source of truth for the card list is ../game.js. Pull CARDS out of it
// textually so the two-seat engine and the playtest slice can never drift.
const fs=require("fs");
const src=fs.readFileSync("../../game.js","utf8");
const a=src.indexOf("const CARDS = [");
const b=src.indexOf("\n];",a);
if(a<0||b<0){console.error("FAIL: CARDS block not found in ../game.js");process.exit(1);}
const block=src.slice(a,b+3);
const CARDS=eval(block.replace("const CARDS =","")+ "");
const out=CARDS.map((c,i)=>({id:(c.god==="Zeus"?"z":"h")+(i%5+1)+"-"+(Object.keys(CARDS).filter(k=>CARDS[k]===c).length),god:c.god,text:c.text,left:c.left,right:c.right}));
// stable ids: consecutive index within each god's deck
const seen={};const ided=CARDS.map(c=>{seen[c.god]=(seen[c.god]||0)+1;return {id:c.god.toLowerCase()+"-"+seen[c.god],god:c.god,text:c.text,left:c.left,right:c.right};});
fs.writeFileSync("cards.json",JSON.stringify(ided,null,1));
console.log("cards.json written:",ided.length,"cards (",Object.keys(seen).map(g=>g+"="+seen[g]).join(" "),")");
