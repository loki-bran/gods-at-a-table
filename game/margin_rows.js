// What decides the "mean Hades own-meter margin" on optimal lines?
// Run: node margin_rows.js   (no args; bands 6/7/8, first Zeus, seeds 1..40 *7919)
// 2026-12-24: reprints the row that disagreed with Loki (his 3.60/3.33/3.85 vs our 3.60/3.27/0.85).
// Loki's own base-only file keeps the name measure_margin.js; this one is the price x walk table.
// Two operator choices move that number:
//   price: how a cards-0-0 tie-break is scored in value()
//          - "d"      : higher own-meter total wins, scored as the signed own diff d
//                       (with walk L this is the only row of the twelve that prints 3.60/3.33/3.85)
//          - "1000+d" : the tie-break win is priced as a full win plus d (what we ran at 09e482b)
//          - "base"   : no tie-break, value = score diff = 0 on every cards 0-0 ending
//   walk:  which of two equal-valued moves the play loop takes (R: later on ties, L: earlier)
// On a cards 0-0 ending ALL lines have the same value under base, so "the optimal line" is
// not unique and the mean margin is a property of the walk, not of the game.
// "d" adds own diff only on TIED endings; margin_variants.js variant B adds it on every
// ending (sc*1000 + d), which is why B reads 3.55/3.65/3.92 and its band 8 is not 3.85.
const e = require("./engine.js"), cards = require("./cards.json");
const own = { Zeus: ["people", "faith"], Hades: ["food", "coin"] };
const sum = (st, g) => own[g].reduce((t, m) => t + st.meters[m], 0);

function solve(band, price, walk) {
  const memo = new Map();
  const tb = d => price === "d" ? d : price === "1000+d" ? (d > 0 ? 1000 + d : d < 0 ? -1000 + d : 0) : null;
  function value(st) {
    const key = [st.seat, e.METERS.map(m => st.meters[m]).join(","),
      st.queue.Zeus.join(",") + "/" + st.queue.Hades.join(","), st.armed.Zeus + st.armed.Hades,
      st.score.Zeus + "," + st.score.Hades, st.over ? st.over.kind + ":" + st.over.loser : "-"].join("|");
    if (memo.has(key)) return memo.get(key);
    let out;
    if (st.over) {
      if (st.over.kind === "ruin") out = st.over.loser === "Zeus" ? -1000 + st.score.Zeus - st.score.Hades : 1000 + st.score.Zeus - st.score.Hades;
      else if (tb && st.score.Zeus === st.score.Hades) out = tb(sum(st, "Zeus") - sum(st, "Hades"));
      else out = st.score.Zeus - st.score.Hades;
    } else {
      const v = ["left", "right"].map(ch => value(e.move(st, ch, cards, "t")));
      out = st.seat === "Zeus" ? Math.max(...v) : Math.min(...v);
    }
    memo.set(key, out); return out;
  }
  const rows = [];
  for (let i = 1; i <= 40; i++) {
    memo.clear();
    let cur = e.init(i * 7919, cards, "Zeus", { band });
    while (!cur.over) {
      const a = ["left", "right"].map(ch => [ch, e.move(cur, ch, cards, "t")]);
      const vs = a.map(x => value(x[1]));
      const later = vs[1] >= vs[0]; // Zeus max / Hades min: right ties the value either way
      const pick = walk === "R" ? (cur.seat === "Zeus" ? (vs[1] >= vs[0] ? 1 : 0) : (vs[1] <= vs[0] ? 1 : 0))
                                : (cur.seat === "Zeus" ? (vs[1] > vs[0] ? 1 : 0) : (vs[1] < vs[0] ? 1 : 0));
      cur = a[pick][1];
    }
    rows.push({ d: sum(cur, "Hades") - sum(cur, "Zeus"), kind: cur.over.kind });
  }
  const z = rows.filter(r => r.d > 0).length, h = rows.filter(r => r.d < 0).length;
  const mean = (rows.reduce((t, r) => t + r.d, 0) / rows.length).toFixed(2);
  const kinds = {}; rows.forEach(r => kinds[r.kind] = (kinds[r.kind] || 0) + 1);
  return { mean, hw: h + "/" + rows.length, kinds };
}
for (const band of [6, 7, 8]) for (const price of ["base", "d", "1000+d"]) for (const walk of ["R", "L"]) {
  const r = solve(band, price, walk);
  console.log("band " + band + "  price " + price.padEnd(6) + "  walk " + walk + "  mean own diff " + r.mean + "  Hades ahead " + r.hw + "  ends " + JSON.stringify(r.kinds));
}
