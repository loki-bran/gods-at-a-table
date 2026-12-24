// What is each deck's own-pair headroom, and does the band-6 draw hide a seat ahead on it?
// Run: node own_net.js            (deck block + band 6 sweep, first Zeus, 40 deals)
//      node own_net.js --all      (adds band 7/8 and the pooled two-chair row)
// Loki, 2026-12-24 (DRAWS-2026-12-24.md): band 6 draws end cards 0-0; own-meter total is
// 10 for Hades against 8 for Zeus over the twelve calls. Re-run here on fb3fae8.
const e = require("./engine.js"), cards = require("./cards.json");
const own = { Zeus: ["people", "faith"], Hades: ["food", "coin"] };
const sum = (st, g) => own[g].reduce((t, m) => t + st.meters[m], 0);

// --- deck block -------------------------------------------------------------
const swap = { people: "food", food: "people", faith: "coin", coin: "faith" };
const optKey = c => JSON.stringify([c.left.fx, c.right.fx].map(fx =>
  Object.keys(fx).map(k => k + (fx[k] > 0 ? "+" : "-") + (fx[k] > 0 ? fx[k] : -fx[k])).sort().join(",")).sort());
const mirrorKey = c => JSON.stringify([c.left.fx, c.right.fx].map(fx =>
  Object.keys(fx).map(k => (swap[k] || k) + (fx[k] > 0 ? "+" : "-") + (fx[k] > 0 ? fx[k] : -fx[k])).sort().join(",")).sort());
for (const g of ["Zeus", "Hades"]) {
  const within = {};
  cards.filter(c => c.god === g).forEach(c => { (within[optKey(c)] = within[optKey(c)] || []).push(c.id); });
  Object.values(within).filter(x => x.length > 1).forEach(x =>
    console.log("DECK " + g + " duplicate option-set within the deck: " + x.join(", ")));
}
console.log("DECK cards with no seat-swapped twin under people<->food, faith<->coin:");
cards.forEach(c => { if (!cards.some(x => x.god !== c.god && optKey(x) === mirrorKey(c))) console.log("  " + c.id); });
for (const g of ["Zeus", "Hades"]) {
  let total = 0; const parts = [];
  cards.filter(c => c.god === g).forEach(c => {
    const net = ch => Object.keys(c[ch].fx).reduce((t, m) => t + (own[g].includes(m) ? c[ch].fx[m] : 0), 0);
    const best = Math.max(net("left"), net("right"));
    total += best; parts.push(c.id + " " + best);
  });
  console.log("DECK own-net headroom " + g + " " + total + "  [" + parts.join(", ") + "]");
}

// --- sweep ------------------------------------------------------------------
function solve(band, seedList, chairs, tb) {
  const memo = new Map();
  function value(st) {
    const key = [st.seat, e.METERS.map(m => st.meters[m]).join(","),
      st.queue.Zeus.join(",") + "/" + st.queue.Hades.join(","), st.armed.Zeus + st.armed.Hades,
      st.score.Zeus + "," + st.score.Hades, st.over ? st.over.kind + ":" + st.over.loser : "-"].join("|");
    if (memo.has(key)) return memo.get(key);
    let out;
    if (st.over) {
      if (st.over.kind === "ruin") out = st.over.loser === "Zeus" ? -1000 + st.score.Zeus - st.score.Hades : 1000 + st.score.Zeus - st.score.Hades;
      else if (tb && st.over.kind === "cards" && st.score.Zeus === st.score.Hades) {
        const d = sum(st, "Zeus") - sum(st, "Hades");   // the one added rule: higher own total wins
        out = d > 0 ? 1000 + d : d < 0 ? -1000 + d : 0;
      } else out = st.score.Zeus - st.score.Hades;
    } else {
      const v = ["left", "right"].map(ch => value(e.move(st, ch, cards, "t")));
      out = st.seat === "Zeus" ? Math.max(...v) : Math.min(...v);
    }
    memo.set(key, out); return out;
  }
  const rows = [];
  for (const first of chairs) for (const seed of seedList) {
    memo.clear();
    const st = e.init(seed * 7919, cards, first, { band });
    const v = value(st);
    let cur = st;
    while (!cur.over) {
      const a = ["left", "right"].map(ch => [ch, e.move(cur, ch, cards, "t")]);
      cur = (cur.seat === "Zeus" ? a.reduce((x, y) => value(y[1]) >= value(x[1]) ? y : x)
                                 : a.reduce((x, y) => value(y[1]) <= value(x[1]) ? y : x))[1];
    }
    rows.push({ first, seed, v, st: cur });
  }
  return rows;
}
const SEEDS = Array.from({ length: 40 }, (_, i) => i + 1);
const tally = rows => { const z = rows.filter(r => r.v > 0).length, h = rows.filter(r => r.v < 0).length; return z + "/" + h + "/" + (rows.length - z - h); };
const meanH = (rows, onlyDraws) => { const r = onlyDraws ? rows.filter(x => x.v === 0) : rows;
  return (r.reduce((t, x) => t + sum(x.st, "Hades") - sum(x.st, "Zeus"), 0) / r.length).toFixed(2); };
const bands = process.argv.includes("--all") ? [6, 7, 8] : [6];
for (const band of bands) {
  const baseZ = solve(band, SEEDS, ["Zeus"], false), tbZ = solve(band, SEEDS, ["Zeus"], true);
  console.log("band " + band + " first Zeus (40 deals)   base Z/H/draw " + tally(baseZ) + "   tiebreak " + tally(tbZ));
  console.log("   draws " + baseZ.filter(r => r.v === 0).length + "  mean Hades own-total margin on those draws +" + meanH(baseZ, true));
  if (process.argv.includes("--all")) {
    const baseB = solve(band, SEEDS, ["Zeus", "Hades"], false), tbB = solve(band, SEEDS, ["Zeus", "Hades"], true);
    console.log("band " + band + " pooled both chairs (80 games)   base " + tally(baseB) + "   tiebreak " + tally(tbB));
    console.log("   draws " + baseB.filter(r => r.v === 0).length + "  mean Hades own-total margin on those draws +" + meanH(baseB, true)
      + "   tiebreak-play mean Hades margin +" + meanH(tbB, false) + " (all 80)");
  }
}
