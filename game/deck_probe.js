// Deck-route probe: same zero-sum minimax as solve_win.js, but the DECK changes and the win line
// stays symmetric (both seats both>=band). Base is the control: its rows must match solve_win.js
// --zeus both:N --hades both:N and solve_food.js's pooled base row at the same band.
// Usage: node deck_probe.js [--band 6|5] [--only name] [--first Zeus|Hades|both]
const e=require('./engine.js'), base=require('./cards.json');
const args=process.argv.slice(2);
const flag=n=>{const i=args.indexOf('--'+n); return i>=0?args[i+1]:null;};
const BAND=+(flag('band')||6);
const ONLY=flag('only');
const FIRST=(flag('first')||'both').toLowerCase();
const SEATS=FIRST==='both'?['Zeus','Hades']:[FIRST==='hades'?'Hades':'Zeus'];
if(!['both','zeus','hades'].includes(FIRST)||!Number.isInteger(BAND)){
  console.error('usage: node deck_probe.js [--band 6] [--only name] [--first Zeus|Hades|both]'); process.exit(2);
}
const clone=o=>JSON.parse(JSON.stringify(o));

// A call's fx may touch four meters. The rule says one +2 and one -2; a pair4 call is
// +2 to both of the seat's own meters and -2 to both of the other seat's, which keeps the
// kingdom at 20 and is the shape the README's arithmetic asks for ("own pair by 4").
const P4={Zeus:{people:2,faith:2,food:-2,coin:-2},Hades:{food:2,coin:2,people:-2,faith:-2}};
function setCard(c,id,side,text,fx){const k=c.find(x=>x.id===id); k[side].t=text; k[side].fx=fx;}

const VARIANTS={
  base: c=>c,
  // Zeus only: one call moves his own pair by 4 (zeus-5 left, the "Strike him down" call).
  p4z: c=>{setCard(c,'zeus-5','left','The sky answers',P4.Zeus); return c;},
  // Hades only: the food card becomes the pair card (hades-4 left, "Open the vaults").
  p4h: c=>{setCard(c,'hades-4','left','Open everything',P4.Hades); return c;},
  // Both seats: each has one pair4 call.
  p4b: c=>{setCard(c,'zeus-5','left','The sky answers',P4.Zeus); setCard(c,'hades-4','left','Open everything',P4.Hades); return c;},
  // Both seats, but the pair4 is a tax-only-for-opponent call (same shape, other card slot)
  // to see if the slot matters: zeus-1 left, hades-6 right.
  p4s: c=>{setCard(c,'zeus-1','left','The thunder falls',P4.Zeus); setCard(c,'hades-6','right','The river answers',P4.Hades); return c;},
};

function valueWithMemo(cards){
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

function run(name, cards, first){
  const value=valueWithMemo(cards);
  let z=0,h=0,d=0,reigns=0,ruins=0,cardsEnd=0,turns=0;
  for(let seed=1;seed<=40;seed++){
    value.memo.clear();
    const st=e.init(seed*7919,cards,first,{band:BAND});
    const v=value(st);
    if(v>0) z++; else if(v<0) h++; else d++;
    let cur=st;
    while(!cur.over){
      const a=['left','right'].map(ch=>[ch,e.move(cur,ch,cards,'t')]);
      const pick = cur.seat==='Zeus' ? a.reduce((x,y)=>value(y[1])>=value(x[1])?y:x) : a.reduce((x,y)=>value(y[1])<=value(x[1])?y:x);
      cur=pick[1];
    }
    if(cur.over.kind==='cards') cardsEnd++; else if(cur.over.kind==='ruin') ruins++;
    turns+=cur.turn;
    reigns+=cur.log.filter(l=>l.event==='clean:Zeus'||l.event==='clean:Hades').length;
  }
  return {name, first, z, h, d, reigns, ruins, cardsEnd, turns};
}

console.log(`band ${BAND}, symmetric both>=${BAND}, 40 deals per chair, first seats ${SEATS.join(' + ')}`);
for(const name of ['base','p4z','p4h','p4b','p4s']){
  if(ONLY && name!==ONLY) continue;
  const cards=VARIANTS[name](clone(base));
  const rows=SEATS.map(f=>run(name,cards,f));
  const all={z:0,h:0,d:0,reigns:0,ruins:0,cardsEnd:0};
  for(const r of rows){ all.z+=r.z; all.h+=r.h; all.d+=r.d; all.reigns+=r.reigns; all.ruins+=r.ruins; all.cardsEnd+=r.cardsEnd; }
  for(const r of rows) console.log(`  ${name.padEnd(4)} first ${r.first.padEnd(5)} Zeus ${r.z} / Hades ${r.h} / draw ${r.d}  (clean reigns ${r.reigns}, ruins ${r.ruins}, card-ends ${r.cardsEnd})`);
  console.log(`  ${name.padEnd(4)} pooled      Zeus ${all.z} / Hades ${all.h} / draw ${all.d}  (clean reigns ${all.reigns}, ruins ${all.ruins}, card-ends ${all.cardsEnd})`);
}
