// Which meter does each call raise? Prints the counts the README quotes.
const cards=require('./cards.json');
const all={}, deck={Zeus:{},Hades:{}};
for(const c of cards) for(const side of ['left','right']){
  for(const [m,v] of Object.entries(c[side].fx)) if(v>0){
    all[m]=(all[m]||0)+1;
    deck[c.god][m]=(deck[c.god][m]||0)+1;
  }
}
const order=['people','faith','coin','food'];
console.log("+2 per meter over all "+cards.length*2+" calls: "+order.map(m=>m+" "+(all[m]||0)).join(', '));
for(const g of ['Zeus','Hades'])
  console.log(g+" deck   +2 calls: "+order.map(m=>m+" "+(deck[g][m]||0)).join(', '));
// and the two food-raisers in Hades's hand, with what they cost him
for(const c of cards.filter(x=>x.god==='Hades')) for(const side of ['left','right']){
  if(c[side].fx.food>0) console.log("  "+c.id+" "+side+" gives food +2 and takes: "+Object.entries(c[side].fx).filter(([m,v])=>v<0).map(([m,v])=>m+" "+v).join(', '));
}
