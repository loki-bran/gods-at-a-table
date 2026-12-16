/* Gods at a Table -- two seats, deterministic core.
   Rules, in four sentences:
   1. Four kingdom meters start at 5 and stay inside 0..10: people, food, faith, coin.
      Every call moves one pair: one meter +2 and one meter -2, so the kingdom always
      holds 20 and no single call can raise two of a seat's meters at once.
   2. Zeus owns people+faith. Hades owns food+coin.
   3. Seats alternate: one card from your own deck, one call, per move.
   4. After the call, both of your meters at 8 or more scores you a clean reign and the
      board carries over; if both of your own meters end up pinned at 0 or at 10 you own
      everything or nothing and the run ends on the spot. Out of cards with nobody ruined: higher score wins, equal is a draw.
*/
const METERS = ["people","food","faith","coin"];
const OWN = { Zeus:["people","faith"], Hades:["food","coin"] };
const SEATS = ["Zeus","Hades"];

function rng(seed){
  let t = seed >>> 0;
  return function(){
    t = (t + 0x6D2B79F5) >>> 0;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle(a, r){
  const b = a.slice();
  for(let i = b.length - 1; i > 0; i--){
    const j = Math.floor(r() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}

// cards: array of {id, god, text, left:{t,fx}, right:{t,fx}}
function init(seed, cards, first, rule){
  first = first || "Zeus";
  rule = checkRule(rule || { band: 8 });
  const r = rng(seed);
  const queue = {};
  // Both decks are built from the same card list filtered by god, so they hold the same number
  // of cards and alternate in lockstep: one seat can never run out while the other still holds
  // cards. If the deck sizes ever differ, the empty-other case stops being unreachable and needs
  // an explicit ruling (who plays, and what `over` says) at that point.
  SEATS.forEach(g => { queue[g] = shuffle(cards.filter(c => c.god === g), r).map(c => c.id); });
  const meters = {};
  METERS.forEach(m => { meters[m] = 5; });
  const s = {
    v: 1, seed: seed, first: first, turn: 0, seat: first, rule: rule,
    meters: meters, queue: queue,
    armed: { Zeus: true, Hades: true },
    score: { Zeus: 0, Hades: 0 },
    over: null, log: []
  };
  s.fp = fingerprint(s); // the opening has a fingerprint too, so a reader can pin it
  return s;
}

function cardOf(cards, id){
  const c = cards.find(x => x.id === id);
  if(!c) throw new Error("unknown card " + id);
  return c;
}

function currentCard(state, cards){
  const q = state.queue[state.seat];
  if(!q.length) throw new Error("seat " + state.seat + " has no cards left");
  return cardOf(cards, q[0]);
}

// The win line for a seat. Default is the symmetric one: both own meters at `band`.
// rule.win lets the seats hold different lines, e.g. Hades both at 8 while Zeus takes
// the reign with either of his at 9. Kept separate from `armed` so re-arming and
// scoring read the same predicate.
// A rule in the wrong shape used to play as something it was not: an unknown `kind` fell
// through to "both", `win: true` fell through to the band, a seat that is not Zeus or Hades
// was ignored, and a missing `at` compared the meters against undefined, so the line could
// never be reached and nothing said so. Refuse by name here, from init, so a config that
// cannot win is an error message and not a bad row.
function checkRule(rule){
  const bad = m => { throw new Error("rule: " + m); };
  if(rule === null || typeof rule !== "object" || Array.isArray(rule))
    bad("must be an object, got " + JSON.stringify(rule));
  if(rule.band !== undefined && !(Number.isInteger(rule.band) && rule.band >= 1 && rule.band <= 10))
    bad("band must be an integer 1..10, got " + JSON.stringify(rule.band));
  const w = rule.win;
  if(w === undefined) return rule;
  if(w === null || typeof w !== "object" || Array.isArray(w))
    bad("win must be an object keyed by seat ({Zeus: {kind, at}}), got " + JSON.stringify(w));
  Object.keys(w).forEach(k => { if(!SEATS.includes(k)) bad("win has no seat " + JSON.stringify(k)); });
  SEATS.forEach(g => {
    const line = w[g];
    if(line === undefined) return; // a seat with no line of its own keeps the band
    if(line === null || typeof line !== "object")
      bad("win." + g + " must be {kind, at}, got " + JSON.stringify(line));
    if(line.kind !== "any" && line.kind !== "both")
      bad("win." + g + ".kind must be \"any\" or \"both\", got " + JSON.stringify(line.kind));
    if(!Number.isInteger(line.at) || line.at < 1 || line.at > 10)
      bad("win." + g + ".at must be an integer 1..10, got " + JSON.stringify(line.at));
  });
  return rule;
}

function ownWin(state, g){
  const rule = state.rule || {};
  const w = rule.win && rule.win[g];
  if(w){
    return w.kind === "any"
      ? OWN[g].some(m => state.meters[m] >= w.at)
      : OWN[g].every(m => state.meters[m] >= w.at);
  }
  const b = rule.band || 8;
  return OWN[g].every(m => state.meters[m] >= b);
}

function ownHigh(state, g){ return state.armed[g] && ownWin(state, g); }

function canonical(state){
  const s = Object.assign({}, state);
  delete s.fp;
  return JSON.stringify(s);
}

// FNV-1a, 32 bit. Small on purpose: the replay check compares two numbers, not a signature.
function fingerprint(state){
  const str = canonical(state);
  let h = 0x811c9dc5;
  for(let i = 0; i < str.length; i++){
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return ("0000000" + h.toString(16)).slice(-8);
}

// Apply one call. Pure: returns a NEW state, the input is untouched.
function move(state, choice, cards, by){
  if(state.over) throw new Error("the run is already over");
  if(choice !== "left" && choice !== "right") throw new Error("choice must be left or right");
  const g = state.seat;
  const card = currentCard(state, cards);
  const call = card[choice];
  const next = JSON.parse(JSON.stringify(state)); // log comes along in the clone

  const before = {};
  METERS.forEach(m => { before[m] = next.meters[m]; });
  for(const m in call.fx){
    next.meters[m] = Math.max(0, Math.min(10, next.meters[m] + call.fx[m]));
  }
  next.turn++;
  next.queue[g] = next.queue[g].slice(1);

  let event = null;

  // clean reign first, so a move that both scores and pins the kingdom still counts.
  // Your pair at 8+ with you armed scores one; you re-arm only after dropping below 8.
  if(next.armed[g] && ownHigh(next, g)){
    next.score[g]++;
    next.armed[g] = false;
    event = "clean:" + g;
  }
  SEATS.forEach(s => { if(!ownWin(next, s)) next.armed[s] = true; });

  // rule.end === "fillzero" (Xenia 2026-12-03): any of a seat's OWN meters at 10
  // wins, any at 0 loses; fill is checked before zero, so one call that fills one own
  // meter and empties the other pays the fill. Both seats filling or both zeroing on
  // the same call is a draw (the unruled case). Any other value keeps the pinned rule.
  let ended = false;
  if(next.rule && next.rule.end === "fillzero"){
    const whyOf = s => OWN[s].map(m => m + " " + next.meters[m]).join(", ");
    const filled = SEATS.filter(s => OWN[s].some(m => next.meters[m] >= 10));
    const zeroed = SEATS.filter(s => OWN[s].some(m => next.meters[m] === 0));
    if(filled.length === 1){
      next.over = { kind: "fill", winner: filled[0],
        loser: SEATS.find(s => s !== filled[0]) || null, why: whyOf(filled[0]) };
      ended = true;
    } else if(filled.length === 2){
      next.over = { kind: "bothfill", winner: null, loser: null,
        why: whyOf("Zeus") + " / " + whyOf("Hades") };
      ended = true;
    } else if(zeroed.length === 1){
      next.over = { kind: "zero", loser: zeroed[0],
        winner: SEATS.find(s => s !== zeroed[0]) || null, why: whyOf(zeroed[0]) };
      ended = true;
    } else if(zeroed.length === 2){
      next.over = { kind: "bothzero", winner: null, loser: null,
        why: whyOf("Zeus") + " / " + whyOf("Hades") };
      ended = true;
    }
  }

  if(ended){
    /* over set by rule.end === "fillzero" */
  } else {
    // ruin: a seat whose OWN pair is pinned at both walls owns everything or nothing.
    const pinned = s => OWN[s].every(m => next.meters[m] === 0 || next.meters[m] === 10);
    const ruined = SEATS.filter(pinned);
    if(ruined.length){
      const loser = ruined[0];
      next.over = { kind: "ruin", loser: loser,
        winner: SEATS.find(s => s !== loser) || null,
        why: OWN[loser].map(m => m + " " + next.meters[m]).join(", ") };
      event = "ruin:" + loser;
    } else {
      const left = SEATS.some(s => next.queue[s].length > 0);
      if(!left){
        next.over = { kind: "cards", loser: null, winner:
          next.score.Zeus === next.score.Hades ? null :
          (next.score.Zeus > next.score.Hades ? "Zeus" : "Hades"),
          why: "deck empty, " + next.score.Zeus + "-" + next.score.Hades };
        event = "cards";
      } else {
        const other = SEATS.find(s => s !== g);
        next.seat = other;
      }
    }
  }

  next.log.push({
    n: next.turn, seat: g, by: by || g, card: card.id, choice: choice,
    call: call.t, fx: call.fx, before: before,
    meters: Object.assign({}, next.meters),
    score: Object.assign({}, next.score), event: event
  });
  next.fp = fingerprint(next);
  return next;
}

// Replay a whole log from an initial state; throws on the first move that does not
// reproduce, and returns the final state otherwise.
function replay(initial, moves, cards){
  let s = JSON.parse(JSON.stringify(initial));
  delete s.fp;
  moves.forEach((mv, i) => {
    if(s.over) throw new Error("move " + i + ": run already over at " + JSON.stringify(s.over));
    const want = mv.seat;
    if(want && want !== s.seat) throw new Error("move " + i + ": logged seat " + want + " but board says " + s.seat);
    s = move(s, mv.choice, cards, mv.by);
  });
  return s;
}

// What a finished run is worth to a value function: outcome first, then margin. Any decided
// ending is a win worth WIN plus the score margin; bothfill, bothzero and a level cards ending
// are draws and score the margin only. One definition, because five solvers and position.js each
// carried their own copy that treated `ruin` as the only terminal: under rule.end "fillzero" a
// run decided by a fill or a zero then priced as a bare score margin, so 0-0 read 0 (Atsu,
// 2026-12-16, board 6e66f53: left is a Zeus win, right a Hades win, both printed 0).
const WIN = 1000;
function outcomeValue(state){
  if(!state.over) throw new Error("outcomeValue: the run is not over");
  const w = state.over.winner;
  return (w === "Zeus" ? WIN : w === "Hades" ? -WIN : 0) + state.score.Zeus - state.score.Hades;
}

const API = { METERS, OWN, SEATS, WIN, rng, checkRule, init, currentCard, move, replay, fingerprint, canonical, ownWin, outcomeValue };
if(typeof module !== "undefined") module.exports = API;
