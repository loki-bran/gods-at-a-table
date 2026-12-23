// Does the opener bank a reign on move 1 at band 5? Three counts per band/chair, same 40 deals:
//   any   = deals where SOME first call by the opener leaves both own meters >= band (a reign
//           available on move 1 regardless of whether it is the best call)
//   opt   = deals where the minimax first call IS a reign ("clean:<opener>" on move 1)
//   wins  = the same row the solvers print, so this file's deals can be cross-checked
// The any-count is the control for the search: if any > opt, the solver declined a free reign
// and the count measures preference; band 6 is the control for the band (arithmetically 0).
const e=require('./engine.js'), base=require('./cards.json');
const args=process.argv.slice(2);
const flag=n=>{const i=args.indexOf('--'+n); return i>=0?args[i+1]:null;};
const BANDS=(flag('bands')||'6,5').split(',').map(Number);
const clone=o=>JSON.parse(JSON.stringify(o));

function valueWithMemo(cards,band){
  const memo=new Map();
  function value(st){
    const key=[st.seat, e.METERS.map(m=>st.meters[m]).join(','),
      st.queue.Zeus.join(',')+'/'+st.queue.Hades.join(','),
      st.armed.Zeus+st.armed.Hades,
      st.score.Zeus+','+st.score.Hades,
      st.over? st.over.kind+':'+st.over.loser+':'+st.over.winner : '-'].join('|');
    if(memo.has(key)) return memo.get(key);
    let out;
    if(st.over) out=e.outcomeValue(st);
    else {
      const vals=['left','right'].map(ch=>value(e.move(st,ch,cards,'t')));
      out = st.seat==='Zeus' ? Math.max(...vals) : Math.min(...vals);
    }
    memo.set(key,out); return out;
  }
  value.memo=memo; return value;
}
const ownAtBand=(st,g,band)=>e.OWN[g].every(m=>st.meters[m]>=band);

for(const band of BANDS){
  const cards=clone(base);
  for(const first of ['Zeus','Hades']){
    const value=valueWithMemo(cards,band);
    let any=0,opt=0,z=0,h=0,d=0;
    const misses=[], top={};
    for(let seed=1;seed<=40;seed++){
      value.memo.clear();
      const st=e.init(seed*7919,cards,first,{band});
      const v=value(st);
      if(v>0) z++; else if(v<0) h++; else d++;
      // any: does either side of the top card keep the opener's pair at band?
      const card=e.currentCard(st,cards); top[card.id]=(top[card.id]||0)+1;
      const avail=['left','right'].some(ch=>{
        const nx=e.move(st,ch,cards,'t');
        return ownAtBand(nx,first,band);
      });
      if(avail) any++;
      // optimal principal line
      let cur=st, firstEvent=null;
      while(!cur.over){
        const a=['left','right'].map(ch=>[ch,e.move(cur,ch,cards,'t')]);
        const pick = cur.seat==='Zeus' ? a.reduce((x,y)=>value(y[1])>=value(x[1])?y:x) : a.reduce((x,y)=>value(y[1])<=value(x[1])?y:x);
        cur=pick[1];
        if(cur.log.length===1) firstEvent=cur.log[0].event;
      }
      if(firstEvent==='clean:'+first) opt++;
      else misses.push(`${seed}(card ${st.queue[first][0]} -> ${firstEvent||'none'})`);
    }
    const openerWins = first==='Zeus'?z:h;
    console.log(`band ${band} first ${first}: opt ${opt}/40, any ${any}/40, row Z ${z}-H ${h}-D ${d} (opener ${openerWins})`);
    // The sample caveat: the 40 deals are not a uniform draw of the 6! orders. Each card can
    // open in some deals and not others, so a count of 27 is this sample's share of tax-carrying
    // openers (4 of Zeus's 6 cards, 5 of Hades's), not a deck rate.
    if(!args.includes('--rows')){
      console.log(`  top cards: ${Object.entries(top).sort().map(([k,n])=>k+' '+n).join(', ')}`);
      if(misses.length) console.log(`  no move-1 reign: ${misses.join(' ')}`);
    }
  }
}
