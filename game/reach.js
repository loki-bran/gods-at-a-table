// Can either seat ever get both own meters to 8+, i.e. 16 of the kingdom's 20?
// Exhaustive: the game is a fixed deck order, 12 moves, 2 choices per move.
// We search every line and report the highest own-pair total each seat can reach,
// and whether a clean reign is possible at all.
const e=require('./engine.js'), cards=require('./cards.json');

// own-pair delta of every card side, so the table is visible not asserted
const rows=[];
cards.forEach(c=>["left","right"].forEach(side=>{
  const own=e.OWN[c.god];
  const d=own.reduce((t,m)=>t+(c[side].fx[m]||0),0);
  rows.push({id:c.id,side,own,delta:d});
}));
const byGod={};
rows.forEach(r=>{ (byGod[r.own[0]+"+"+r.own[1]]=byGod[r.own[0]+"+"+r.own[1]]||[]).push(r.delta); });
for(const k in byGod) console.log("own-pair deltas for",k,JSON.stringify(byGod[k].sort((a,b)=>b-a)));

function search(init, cards){
  let best={Zeus:-99,Hades:-99}, seen=new Set(), nodes=0;
  function sumOwn(st,g){ const p=e.OWN[g]; return st.meters[p[0]]+st.meters[p[1]]; }
  function rec(st){
    nodes++;
    const key=st.seat+"|"+e.METERS.map(m=>st.meters[m]).join(",")+"|"+st.queue.Zeus.join(",")+"/"+st.queue.Hades.join(",")+"|"+st.armed.Zeus+st.armed.Hades;
    if(seen.has(key)) return; seen.add(key);
    ["Zeus","Hades"].forEach(g=>{ best[g]=Math.max(best[g], sumOwn(st,g)); });
    if(st.over) return;
    const seat=st.seat;
    ["left","right"].forEach(ch=>{
      let nx; try{ nx=e.move(st,ch,cards,"t"); }catch(err){ return; }
      // adversarial: keep every line, we only care about reachability
      rec(nx);
    });
  }
  rec(init);
  return {best,nodes};
}

let overall={Zeus:-99,Hades:-99}, reach={Zeus:0,Hades:0}, n=0;
for(let seed=1;seed<=60;seed++){
  const r=search(e.init(seed*7919,cards),cards);
  n+=r.nodes;
  ["Zeus","Hades"].forEach(g=>{ overall[g]=Math.max(overall[g],r.best[g]); if(r.best[g]>=16) reach[g]++; });
}
console.log("searched",n,"board states over 60 openings");
console.log("highest own-pair total ever reached: Zeus",overall.Zeus,"(needs 16)",overall.Hades,"(needs 16)");
console.log("openings where a clean reign is reachable: Zeus",reach.Zeus+"/60","Hades",reach.Hades+"/60");
