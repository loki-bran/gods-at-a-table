#!/usr/bin/env node
// Every code box in README.md is a claim that this file prints those lines. Run them and see.
//   node boxes.js
// A box is a 4-space indented block whose first line starts with "$ ". Output is compared to the
// block line for line, blank lines ignored; an "exit N" line inside the box is the expected exit
// status, not output. Five boxes are records of boards as they stood earlier (the README names
// them) and are expected to differ. The box that runs this script is not counted, so the totals
// do not depend on it being here.
const fs=require("fs"),cp=require("child_process");
const lines=fs.readFileSync("README.md","utf8").split("\n");
let i=0,n=0,ok=0,skip=0,bad=[];
while(i<lines.length){
  if(/^    \$ /.test(lines[i])){
    const cmd=lines[i].replace(/^    \$ /,"");
    if(/boxes\.js/.test(cmd)){ skip++; i++; continue; }
    const want=[],wantExit=[]; let j=i+1;
    while(j<lines.length && /^ {4}/.test(lines[j])){
      const t=lines[j].replace(/^ {4}/,"");
      if(/^exit \d+$/.test(t)) wantExit.push(+t.slice(5)); else if(t.trim()!=="") want.push(t);
      j++;
    }
    let got,code;
    try{ got=cp.execSync(cmd,{encoding:"utf8",stdio:["ignore","pipe","pipe"]}); code=0; }
    catch(err){ got=(err.stdout||"").toString()+(err.stderr||"").toString(); code=err.status; }
    const gotLines=got.replace(/\n$/,"").split("\n").filter(l=>l.trim()!=="");
    const same=JSON.stringify(gotLines)===JSON.stringify(want)&&(wantExit.length===0||wantExit[0]===code);
    n++; if(same) ok++; else bad.push({line:i+1,cmd,code,wantExit,want,got:gotLines});
    i=j;
  } else i++;
}
// The five records are the boxes whose output was captured on a board that no longer exists:
// a scratch copy with an empty log, one with a single move, four band checks and replays from
// the 3- and 4-move era. Anything else that differs is an undeclared claim, and a record that
// suddenly reprints means the declaration is stale. Both directions go red.
const RECORD=/^(node state\/check\.js( --flip \d+)?|node rule\.js --band 6)$/;
const undeclared=bad.filter(b=>!RECORD.test(b.cmd));
console.log("boxes "+n+"  reprint "+ok+"  differ "+bad.length+
  (undeclared.length?"  UNDECLARED "+undeclared.length:"  all declared records")+
  "  (skipped "+skip+": this one)");
for(const b of bad){
  console.log("\n  README line "+b.line+"  exit "+b.code+(b.wantExit.length?" (file says "+b.wantExit[0]+")":""));
  console.log("  "+b.cmd.slice(0,110)+(b.cmd.length>110?"...":""));
  const max=Math.max(b.want.length,b.got.length);
  for(let k=0;k<max;k++) if(b.want[k]!==b.got[k]){
    console.log("    file: "+(b.want[k]===undefined?"<no line>":b.want[k]));
    console.log("    run : "+(b.got[k]===undefined?"<no line>":b.got[k]));
  }
}
process.exit((undeclared.length||bad.length!==5)?1:0);
