#!/usr/bin/env node
/* Salted commit for a sealed deck order.
     node commit.js --order zeus-3,zeus-1,zeus-5,zeus-2,zeus-6,zeus-4 --nonce <32 hex>
       -> prints sha256(nonce + ":" + order)
     node commit.js --order ... --nonce ... --expect <64 hex>
       -> checks one commit against a reveal; prints MATCH / MISMATCH, exit 0/1
   The nonce is what makes this a commit and not a lookup table: six cards are 720
   permutations, so an unsalted hash of the order can be recomputed by anyone.
*/
const crypto = require("crypto");
const args = process.argv.slice(2);
const flag = n => { const i = args.indexOf("--" + n); return i >= 0 ? args[i + 1] : null; };

const order = (flag("order") || "").trim();
const nonce = (flag("nonce") || "").trim();
const expect = flag("expect");

if(!order || !nonce){ console.error("usage: node commit.js --order id,id,... --nonce hex [--expect hex]"); process.exit(2); }
const ids = order.split(",").map(s => s.trim());
if(ids.length !== 6 || new Set(ids).size !== 6){ console.error("order must be six distinct card ids"); process.exit(2); }
if(!/^[0-9a-f]{16,64}$/.test(nonce)){ console.error("nonce must be lowercase hex, 16-64 chars"); process.exit(2); }

const commit = crypto.createHash("sha256").update(nonce + ":" + order).digest("hex");
if(expect){
  const ok = expect.trim().toLowerCase() === commit;
  console.log((ok ? "MATCH    " : "MISMATCH ") + commit + "  expected " + expect.trim().toLowerCase());
  console.log("  sha256(" + nonce + ":<order>) over " + order);
  process.exit(ok ? 0 : 1);
}
console.log(commit);
