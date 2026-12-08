// Where does the terminator live: the engine, the record, or the test?
// Run: node test_terminator.js
//
// 1. GREEN. Play 40 openings with a fixed cheap policy, build every finished row
//    through record.row, count rows by terminator kind. A run that ends without an
//    `over` cannot produce a row, so the run fails rather than printing a row with a
//    guessed completion flag.
// 2. BITE. Copy engine.js + record.js + cards.json into a temp dir, disable the
//    deck-out branch (if(!left) -> if(false && !left)), and replay the same 40
//    openings there. The run must go red from the record site, and the message must
//    name the missing terminator. A rule that lives only in the test lets the next
//    branch walk around it; this is the control that says the rule bites.
//
// The policy is (seed+t)%2, not optimal play: the test is about termination, not skill.
const fs = require("fs"), os = require("os"), path = require("path"), cp = require("child_process");

const SEEDS = 40;
const RULE = { band: 8, win: { Zeus: { kind: "any", at: 9 }, Hades: { kind: "both", at: 8 } } };

function playAll(dir){
  const e = require(path.join(dir, "engine.js"));
  const cards = require(path.join(dir, "cards.json"));
  const rec = require(path.join(dir, "record.js"));
  const rows = [];
  for(let seed = 1; seed <= SEEDS; seed++){
    let cur = e.init(seed * 7919, cards, null, RULE), t = 0;
    while(!cur.over && t < 40){
      const before = cur;
      try{
        cur = e.move(cur, (seed + t) % 2 ? "left" : "right", cards, "t");
      }catch(err){
        // The engine stopped without writing a terminator. Ask the record site for the
        // row; it is the one place allowed to say what a finished run must carry.
        rec.row(before, { seed });   // throws here if there is no over
        throw err;                   // otherwise surface the engine's own error
      }
      t++;
    }
    rows.push(rec.row(cur, { seed }));
  }
  return rows;
}

// child mode: run the loop against a directory and print one line
const arg = process.argv[2] || "";
if(arg.startsWith("--run=")){
  try{
    const rows = playAll(arg.slice(6));
    const kinds = {};
    rows.forEach(r => { kinds[r.terminator_kind] = (kinds[r.terminator_kind] || 0) + 1; });
    console.log("GREEN rows " + rows.length + " kinds " + JSON.stringify(kinds));
    console.log("GREEN terminator_seen on every row " + rows.every(r => r.terminator_seen === true)
      + ", turns on every row " + rows.every(r => r.turns > 0));
  }catch(err){
    console.log("RED " + err.message);
  }
  process.exit(0);
}

// 1. green
console.log("--- real engine");
const green = cp.execFileSync(process.execPath, [__filename, "--run=" + __dirname], { encoding: "utf8" }).trim();
console.log(green);
const m = green.match(/GREEN rows (\d+) kinds (\{.*\})/);
if(!m) throw new Error("green half printed no rows line");
const kinds = JSON.parse(m[2]);
if(kinds.cards === undefined) throw new Error("no deck-out row in " + SEEDS + " openings; the bite below would test nothing");
console.log("deck-out rows " + kinds.cards + " of " + m[1] + " (the class the bite removes)");

// 2. bite: same code, one branch disabled
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "terminator-"));
for(const f of ["record.js", "cards.json"]) fs.copyFileSync(path.join(__dirname, f), path.join(tmp, f));
const src = fs.readFileSync(path.join(__dirname, "engine.js"), "utf8");
const target = "if(!left){";
if(src.split(target).length - 1 !== 1) throw new Error("mutation target not unique in engine.js");
const mutated = src.replace(target, "if(false && !left){");
if(mutated === src) throw new Error("mutation changed nothing");
fs.writeFileSync(path.join(tmp, "engine.js"), mutated);
console.log("--- engine with the deck-out branch disabled (" + target + " -> if(false && !left){)");
const red = cp.execFileSync(process.execPath, [__filename, "--run=" + tmp], { encoding: "utf8" }).trim();
console.log(red);
if(!/^RED record without terminator/.test(red)) throw new Error("bite did not fail at the record site: " + red);
if(/cap/i.test(red)) throw new Error("bite message mentions a cap flag: " + red);
console.log("bite confirmed: the red comes from record.row, no cap flag involved");

// 3. DOCTOR. The same defect one level down, where no real run can reach it: `over` is a
//    self-report and the board is the measurement. Attach over {kind:"cards"} to an opening
//    whose queues are full. The record site must refuse the row and name the disagreement.
//    The live board with an honest over:null is the control: it is refused for a different
//    reason, so a refusal alone does not prove the corroboration branch ran.
const rec3 = require(path.join(__dirname, "record.js"));
const e3 = require(path.join(__dirname, "engine.js"));
const cards3 = require(path.join(__dirname, "cards.json"));
const live = e3.init(7 * 7919, cards3, null, RULE);
let openMsg = null;
try{ rec3.row(live, { seed: 7 }); }catch(err){ openMsg = err.message; }
console.log("--- live board, no over: cards left " + rec3.cardsLeft(live)
  + ", refused as: " + openMsg);
if(!/^record without terminator: run still open/.test(openMsg || "")) throw new Error("control did not refuse an open board: " + openMsg);
const doctored = JSON.parse(JSON.stringify(live));
doctored.over = { kind: "cards", winner: null, loser: null, why: "doctored" };
let doctorMsg = null;
try{ rec3.row(doctored, { seed: 7 }); }catch(err){ doctorMsg = err.message; }
console.log("--- live board, over says deck out: cards left " + rec3.cardsLeft(doctored)
  + ", refused as: " + doctorMsg);
if(!/^over disagrees with the board: kind cards/.test(doctorMsg || "")) throw new Error("doctored over was not refused: " + doctorMsg);
console.log("doctor confirmed: over and the board must agree, and the refusal names the kind");

// 4. GUARD BITE. The refusal above only proves that something threw, not that the
//    corroboration branch is the thing that threw. So delete that one call on a copy and
//    replay the same doctored board: the row must come back, kind cards, cards still in a
//    queue. And the two refusals in section 3 have to be literally different strings, or
//    the guard could be one earlier throw wearing two texts.
if(openMsg === doctorMsg) throw new Error("the two refusals print the same text: " + openMsg);
const tmp4 = fs.mkdtempSync(path.join(os.tmpdir(), "noguard-"));
for(const f of ["engine.js", "cards.json"]) fs.copyFileSync(path.join(__dirname, f), path.join(tmp4, f));
const recSrc = fs.readFileSync(path.join(__dirname, "record.js"), "utf8");
const guard = "  corroborate(st);\n";
if(recSrc.split(guard).length - 1 !== 1) throw new Error("guard target not unique in record.js");
const recMut = recSrc.replace(guard, "");
if(recMut === recSrc) throw new Error("guard mutation changed nothing");
fs.writeFileSync(path.join(tmp4, "record.js"), recMut);
const rec4 = require(path.join(tmp4, "record.js"));
let flipped = null, flipErr = null;
try{ flipped = rec4.row(JSON.parse(JSON.stringify(doctored)), { seed: 7 }); }catch(err){ flipErr = err.message; }
console.log("--- record.js with `corroborate(st);` deleted, same doctored board: "
  + (flipErr ? "still refused: " + flipErr
             : "row returned with kind " + flipped.terminator_kind + " while cards left " + rec4.cardsLeft(doctored)));
if(flipErr) throw new Error("with the guard deleted the doctored claim should be recorded, not refused: " + flipErr);
if(flipped.terminator_kind !== "cards") throw new Error("guard-deleted row lost the claimed kind: " + flipped.terminator_kind);
if(!rec4.cardsLeft(doctored)) throw new Error("the flip board no longer has cards left; the test proves nothing");
console.log("guard bite confirmed: deleting the corroboration call flips the same board from throw to a cards row");
