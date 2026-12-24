// Where the margin comes from: count the two decks by what each call does.
//   node count_cards.js
// Each call is classified by its effect on that god's OWN pair and on the OPPONENT's pair:
//   double    own meter up AND opponent meter down   (pays both sides of the ledger at once)
//   mixed     exactly one of those two
//   own+-but-opp+  helps your own pair while helping theirs
// Totals are summed because the engine sums fx over the pair, not one meter at a time.
const cards=require("./cards.json");
const OWN={Zeus:["people","faith"],Hades:["food","coin"]};

const out={};
for(const g of ["Zeus","Hades"]){
  const opp=OWN[g==="Zeus"?"Hades":"Zeus"];
  const s={cards:0,calls:0,double:0,mixed:0,ownGain:0,oppLoss:0,ids:[]};
  for(const c of cards.filter(c=>c.god===g)){
    s.cards++; s.ids.push(c.id);
    for(const ch of ["left","right"]){
      const fx=c[ch].fx; s.calls++;
      const og=OWN[g].reduce((t,m)=>t+(fx[m]||0),0);
      const ol=opp.reduce((t,m)=>t+(fx[m]||0),0);
      if(og>0) s.ownGain+=og;
      if(ol<0) s.oppLoss+=(-ol);
      if(og>0&&ol<0) s.double++;
      else if(og>0||ol<0) s.mixed++;
    }
  }
  out[g]=s;
}

for(const g of ["Zeus","Hades"]){
  const s=out[g];
  console.log(`${g}: ${s.cards} cards, ${s.calls} calls`);
  console.log(`   double (own+, opp-) ${s.double}   mixed ${s.mixed}`);
  console.log(`   total own-meter gain ${s.ownGain}   total opponent-meter loss ${s.oppLoss}`);
}

const gap=out.Hades.ownGain-out.Zeus.ownGain;
console.log(`\nown-meter gain gap, Hades minus Zeus: ${gap}`);
// A check that can fail: if the decks were level this prints 0, and the page's
// section 4 argument would have nothing to stand on.
console.log(`decks level on own-meter gain: ${gap===0}`);
console.log(`cards level: ${out.Zeus.cards===out.Hades.cards}   calls level: ${out.Zeus.calls===out.Hades.calls}`);
console.log(`double-call gap, Hades minus Zeus: ${out.Hades.double-out.Zeus.double}`);

// Which card is the extra one: pair every card with its mirror image under
// people<->food, faith<->coin. A mirror-consistent deck maps one-to-one and preserves
// own-meter headroom, so every unpaired card and every doubled image is the imbalance.
const MIR={people:"food",food:"people",faith:"coin",coin:"faith"};
const mirFx=fx=>{const o={};for(const m in fx)o[MIR[m]]=fx[m];return o;};
const branch=fx=>Object.keys(fx).sort().map(m=>m+(fx[m]>0?"+":"")+fx[m]).join(",");
const optionSet=c=>[branch(c.left.fx),branch(c.right.fx)].sort().join(" | ");
const bestOwn=c=>{
  let b=-99;
  for(const ch of ["left","right"]){let t=0;for(const m of OWN[c.god])t+=(c[ch].fx[m]||0);b=Math.max(b,t);}
  return b;
};
console.log("\nmirror image of each card (people<->food, faith<->coin), and who holds it:");
for(const g of ["Zeus","Hades"]){
  const other=g==="Zeus"?"Hades":"Zeus";
  for(const c of cards.filter(c=>c.god===g)){
    const img=optionSet({left:{fx:mirFx(c.left.fx)},right:{fx:mirFx(c.right.fx)}});
    const hits=cards.filter(x=>x.god===other&&optionSet(x)===img).map(x=>x.id);
    const self=optionSet(c)===img;
    console.log(`  ${c.id}  own+${bestOwn(c)}  ->  ${hits.length?hits.join(","):(self?"itself":"NONE")}`);
  }
}
const head=g=>cards.filter(c=>c.god===g).reduce((t,c)=>t+bestOwn(c),0);
const hz=head("Zeus"), hh=head("Hades");
console.log(`\nown-meter headroom, better branch per card: Zeus ${hz}  Hades ${hh}`);
console.log(`headroom level: ${hz===hh}   (the control: a mirror-consistent deck prints true)`);
