// The playtest slice (../index.html) is the ad; cards.json is the deck the two-seat
// engine actually deals. This is the guard between them, and it is one-directional on
// purpose: every card the engine can deal must be a scene a player has already met. The
// slice may carry extra scenes of its own (each god is a level), so extras are printed
// and never fail the check.
//
// Usage: node slicecheck.js [--slice <path-to-index.html>] [--pretend-missing <deck-card-id>]
// Exit 0 = every deck card has a scene. Exit 1 = at least one is missing, and it is named.
// --pretend-missing is the control, not a mode: it removes one deck card's scene from the
// slice side and says so on the first line, so a red run cannot be mistaken for the shipped
// state. Same shape as `state/check.js --flip 1`.
const fs = require("fs");
const path = require("path");

const args = process.argv.slice(2);
const flag = n => { const i = args.indexOf("--" + n); return i >= 0 ? args[i + 1] : null; };
const slicePath = path.resolve(flag("slice") || path.join(__dirname, "..", "index.html"));
const deck = require("./cards.json");

function block(src, name) {
  const head = "const " + name + " = [";
  const a = src.indexOf(head);
  if (a < 0) return null;
  const b = src.indexOf("\n];", a);
  if (b < 0) return null;
  return eval(src.slice(a + head.length - 1, b + 2)); // the array literal itself
}

// One card is the same scene as another when god, prose, both button labels and both
// fx maps agree. Key order does not count, and neither does an id, because the slice
// carries none.
function canon(c) {
  const fx = f => Object.keys(f || {}).sort().map(k => k + ":" + f[k]).join(",");
  return [c.god, c.text, c.left.t, fx(c.left.fx), c.right.t, fx(c.right.fx)].join(" | ");
}

const src = fs.readFileSync(slicePath, "utf8");
const zeus = block(src, "ZEUS_CARDS");
const hades = block(src, "HADES_CARDS");
if (!zeus || !hades) {
  console.error("FAIL    no ZEUS_CARDS and HADES_CARDS blocks in " + slicePath);
  process.exit(2);
}
let scenes = zeus.concat(hades);
const pretend = flag("pretend-missing");
if (pretend) {
  const target = deck.find(c => c.id === pretend);
  if (!target) { console.error("FAIL    no card " + pretend + " in cards.json"); process.exit(2); }
  const k = canon(target);
  scenes = scenes.filter(c => canon(c) !== k);
  console.log("control pretend-missing " + pretend + "  one scene removed from the slice side");
}
const byKey = new Map(scenes.map(c => [canon(c), c]));
const deckKeys = new Set(deck.map(canon));

const missing = deck.filter(c => !byKey.has(canon(c)));
const extra = scenes.filter(c => !deckKeys.has(canon(c)));
const count = (arr, g) => arr.filter(c => c.god === g).length;

console.log("slice   " + path.relative(process.cwd(), slicePath) + "  " + scenes.length +
  " scenes (Zeus " + count(scenes, "Zeus") + ", Hades " + count(scenes, "Hades") + ")");
console.log("deck    cards.json  " + deck.length + " cards (Zeus " + count(deck, "Zeus") +
  ", Hades " + count(deck, "Hades") + ")");
console.log("covered " + (deck.length - missing.length) + " of " + deck.length +
  " deck cards have a scene");
for (const c of missing) {
  console.log("  MISSING  " + c.id.padEnd(8) + c.text);
}
console.log("extra   " + extra.length + " scene(s) the deck does not deal" +
  (extra.length ? " (the slice may have its own)" : ""));
for (const c of extra) {
  console.log("  slice-only  " + c.god.padEnd(5) + " " + c.text);
}
if (missing.length) {
  console.log("FAIL    a card the engine can deal is not on the table a stranger plays");
  process.exit(1);
}
console.log("OK      every card the engine deals is a scene a player has met");
