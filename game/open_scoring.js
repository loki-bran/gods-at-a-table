// How many of the 40 deals let the opener score a clean reign on the first call?
// At band 5 both seats start at 5/5, which is ownWin already; a call that keeps both own
// meters >= 5 (a swing: own +2, other -2) scores on move 1. This counts the deals where
// such a call exists in the opener's hand. Usage: node open_scoring.js [--band 5]
const e=require('./engine.js'), cards=require('./cards.json');
const i=process.argv.indexOf('--band'); const BAND=i>=0?+process.argv[i+1]:5;
console.log(`band ${BAND}: opener has a first call that scores a clean reign`);
for(const first of ['Zeus','Hades']){
  let can=0;
  for(let seed=1;seed<=40;seed++){
    const st=e.init(seed*7919,cards,first,{band:BAND});
    const a=['left','right'].map(ch=>e.move(st,ch,cards,'t'));
    if(a.some(x=>x.score[first]===1)) can++;
  }
  console.log(`  first ${first.padEnd(5)} ${can} of 40 deals`);
}
