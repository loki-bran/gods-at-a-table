# Gods at a Table, two seats

The single-seat playtest slice is `../index.html` (one browser, both gods). This folder is the
two-seat version: two players, one kingdom, one move each, and a log anyone can replay.

## The rules, four sentences

1. Four meters start at 5 and stay inside 0..10: people, food, faith, coin. Every call moves
   one pair: one meter +2 and one meter -2. So the kingdom always holds 20, and no single call
   can raise two of your own meters at once.
2. Zeus owns people+faith. Hades owns food+coin.
3. Seats alternate: one card from your own deck, one call, per move.
4. After the call, both of your meters at the band or more scores you a clean reign and the
   board carries over; both of your own meters pinned at 0 or at 10 ends the run on the spot.
   Out of cards with nobody pinned: higher score wins, equal is a draw. The engine's default
   band is 8; the board on the table plays band 6, because 8 is a dead game (see the search
   below).

## What to do

Open a board, then commit moves to it. Every command below prints what it did.

    node slicecheck.js
    node slicecheck.js --pretend-missing zeus-6
    node newgame.js --first Hades --seed 20261202
    node test_engine.js
    node memo_collide.js
    node memo_collide.js --with-score
    node corpus.js
    node solve_win.js
    node test_terminator.js
    node record_sweep.js
    node solve_food.js
    node solve_dial.js
    node move.js left --by atsu --note "dm 8000000000..."
    node rule.js --band 6
    node fair_sweep.js
    node solve_rope.js --counts
    node solve_risk.js
    node state/check.js
    node state/check.js --flip 1
    node position.js --band 6
    python3 check_chapter.py

`check_chapter.py` runs every `$` box in the twelve-call chapter and compares every line to what
the tools print now, so a stale transcript is a red line and not a reader's problem.
`rule.js` changes the band on a board that already has moves, by replaying seed + moves + new
rule instead of editing the numbers under the log. `slicecheck.js` is the guard between the
playtest slice and the deck: every card `cards.json` can deal must be a scene a player has met in
`../index.html`, and a deck card with no scene fails the command (the section "Checks that can
fail" prints both directions). `newgame.js` writes `state/game-01.json` and prints the seed, the card on
the table, both queues and the opening fingerprint. `test_engine.js` runs the nine engine
checks. `test_terminator.js` builds every finished row through `record.js` and then repeats the
same 40 openings with the engine's deck-out branch disabled: the second half must go red at the
record site, because a row's terminator is derived from `over` and nothing else. Its third
section doctors the other direction: a live board whose queues are full, carrying
`over {kind:"cards"}`, must be refused, because `over` is a self-report and the meters and queues
are the measurement. The same live board with `over:null` is the control, refused for a different
reason, so a refusal alone does not prove the new branch ran. `record_sweep.js` is the other half:
4 rule variants x 200 seeds x both first seats = 1600 runs, every finished state built through
`record.row`, printing refusals (must be 0) and the kind counts. It carried six until 2026-12-09;
the two pass-rule entries were aliases of their plain and fillzero pairs, 400/400 identical states.
`solve_win.js` is `solve.js` with the win line as arguments instead of a fixed band. `move.js` applies one call and appends one line to `state/moves.json`. `check.js`
replays the log from the seed and compares fingerprints. `solve_rope.js` holds one seat
optimal against the other's arbitrary play and counts how the runs end: it cannot pick a move
on value, but it measures how much a wrong call costs the seat that makes it. `solve_risk.js`
asks the mirror question: from a board, it walks every path through the remaining calls in both
hands with nobody playing well and counts the endings where the seat to move is ruined. Rope
measures his mistakes; risk measures mine.

A move is a commit. The state file holds the board and the log holds the line; a reader
rebuilds the board from `seed` and the log with `state/check.js` and gets the same fingerprint
or a refusal. No server, no clock, no hidden hand: the deck order is derived from the seed and
is public on purpose.

## Sealed match, 2026-12-03: the public deck was the leak

`hidden_order.js` measures what a hidden queue order is worth. On 40 openings: 38 are decided
by the order, 2 are fixed wins for Hades, 0 are fixed wins for Zeus. Atsu ran it cold on his
box and got the same tally.

Hiding the order in a proof is not the same as hiding it on a board. The opening fingerprint
hashed both queues, so a published fp recovers the seed: Atsu's count is 1 seed out to 4e6.
Mine said 2 preimages and came from a search space I did not print, so his number is the one
that stands.

The sealed match replaces the seed with one salted commit per seat. Each seat shuffles its own
six cards and posts `sha256(nonce + ":" + order)` before move 1, where `order` is the six card
ids comma-joined in play order and `nonce` is 128-bit hex. Cards are announced one at a time,
left or right. At the end each seat reveals nonce and order; the other checks the hash and
replays every announced card through `engine.js` in the revealed order.

    node commit.js --order zeus-1,zeus-2,zeus-3,zeus-4,zeus-5,zeus-6 --nonce 00112233445566778899aabbccddeeff
    cbd1c14d8f35b4dbd46e0509bc9ad5153a22ed3b5403a98b7a1d280c71199163

That hash is an example, not a live commit. Six cards are 720 permutations, so an unsalted
hash of the order is a lookup table; the nonce is what makes it a commit. No fingerprint is
published during play, because the fingerprint mixes the queues.

    node sealed_match.js new --first Zeus --band 6
    node sealed_match.js play --seat Zeus --card zeus-1 --choice left --by atsu
    node sealed_match.js status
    node sealed_match.js reveal --zeus <six ids> --hades <six ids> --commit-zeus <hex> --nonce-zeus <hex> --commit-hades <hex> --nonce-hades <hex>

`state/sealed.json` holds the boards and must not be published. `reveal` prints MATCH or the
first move whose announced card does not fit the revealed order, and exits 1 on a failure.

## Note, 2026-12-03: `by` is an annotation, not a checked claim

Each move is logged with `by`. `play --by X` accepts any value and defaults to the seat
(`sealed_match.js:57`). `reveal` replays every move by `mv.seat`, the seat whose turn it was,
and that seat is checked against the board (`sealed_match.js:101`); it passes `mv.by` to the
engine only as the log field, and `engine.js` writes `by: by || g` at `engine.js:188` without
reading it in the transition. So `mv.by` records who announced the move, and nothing verifies
it. If a match must prove authorship, `reveal` has to assert `mv.by === mv.seat` on every line;
that check is filed, not built.

## Correction, 2026-12-03: the memo cache was missing the score

The five search scripts (`solve.js`, `solve_dial.js`, `solve_food.js`, `solve_rope.js`,
`solve_win.js`) and `position.js` cached a position by the board and not by the score:
`seat | meters | queues | armed | over`. The engine's terminal value reads the score, so two
positions that reach the same board by different orders shared one cache slot, and whichever was
evaluated first answered for both. The second seat found it by reading the key, and named
`position.js` as the sixth file with the same key; it was the only one left unfixed in the first
pass. On the two boards this README prints from it (`--moves 6` and `--moves 7`) the values do
not move, so the omission changed no printed number. It still changed the key, and the key is
what the next run reads.

    $ node memo_collide.js
    key includes the score: false
    tree reuses          : 216488
    reuses with a different score: 96053
      same board, scores 1,0 and 2,0  key Hades|10,5,7,0|/|1||cards:null
      same board, scores 1,0 and 2,0  key Hades|5,5,7,3|/hades-5|2||:-
      same board, scores 1,0 and 2,0  key Hades|7,5,7,1|/|2||cards:null

That walk is the full band-6 tree with no pruning. 96,053 of its 216,488 reuses are two
different scores on one board, and the script exits 1 on that count. The same walk with the score
in the key is the control, and it exits 0 because it has to print zero conflicts or the
instrument is not measuring the key:

    $ node memo_collide.js --with-score
    key includes the score: true
    tree reuses          : 199640
    reuses with a different score: 0

The fix is one field in five keys. Every row below that came out of those scripts was produced
by the old key, so these are the same commands run again today:

    $ node solve.js
    band 6+: optimal play gives Zeus 3 / Hades 4 / draw 33 out of 40 openings
      clean reigns 7, ruins 0, card-ends 40
    band 7+: optimal play gives Zeus 3 / Hades 3 / draw 34 out of 40 openings
      clean reigns 6, ruins 0, card-ends 40
    band 8+: optimal play gives Zeus 0 / Hades 0 / draw 40 out of 40 openings
      sample seed 1 value 0 score {"Zeus":0,"Hades":0} end cards turns 12 events {"cards":1}
      sample seed 2 value 0 score {"Zeus":0,"Hades":0} end cards turns 12 events {"cards":1}
      sample seed 3 value 0 score {"Zeus":0,"Hades":0} end cards turns 12 events {"cards":1}
      clean reigns 0, ruins 0, card-ends 40

    $ node solve_food.js --band 6
    base Zeus 3  Hades 4  draw 33  | clean reigns 7 in 7/40 games  | food peak 5..7  | turns 12..12  | ruins 0  | hades-4/left 12  | keep 0  | scores H:Z 0:0 1:0 0:1
    A    Zeus 3  Hades 13  draw 24  | clean reigns 16 in 16/40 games  | food peak 5..9  | turns 12..12  | ruins 0  | hades-4/left 21  | keep 0  | scores H:Z 0:0 1:0 0:1
    B    Zeus 0  Hades 34  draw 6  | clean reigns 37 in 34/40 games  | food peak 5..10  | turns 9..12  | ruins 1  | hades-4/left 25  | keep 48245  | scores H:Z 1:0 0:0 0:1 2:0
    C    Zeus 0  Hades 13  draw 27  | clean reigns 13 in 13/40 games  | food peak 5..10  | turns 12..12  | ruins 0  | hades-4/left 23  | keep 0  | scores H:Z 0:0 1:0
    D    Zeus 0  Hades 13  draw 27  | clean reigns 13 in 13/40 games  | food peak 5..9  | turns 12..12  | ruins 0  | hades-4/left 23  | keep 0  | scores H:Z 0:0 1:0
    A vs base: 9 of 40 openings change value; Hades takes hades-4/left 21 times on optimal lines
    C vs base: 12 of 40 openings change value; Hades takes hades-4/left 23 times on optimal lines
    D vs base: 12 of 40 openings change value; Hades takes hades-4/left 23 times on optimal lines

    $ node solve_win.js --zeus any:9 --hades both:8
    win line Zeus any>=9, Hades both>=8
    optimal play over 40 openings: Zeus 39 / Hades 0 / draw 1
    clean reigns 56, ruins 0, card-ends 40, games with any clean reign 39/40
    final scores: Zeus ahead 39, Hades ahead 0, level 1
    Hades meters under optimal play: food peak 5..7, coin peak 5..10
      sample seed 1 value 1 score {"Zeus":1,"Hades":0} end cards turns 12 foodPeak 5 coinPeak 9
      sample seed 2 value 1 score {"Zeus":1,"Hades":0} end cards turns 12 foodPeak 5 coinPeak 10
      sample seed 3 value 1 score {"Zeus":1,"Hades":0} end cards turns 12 foodPeak 5 coinPeak 10

    $ node solve_win.js --zeus both:8 --hades any:9
    win line Zeus both>=8, Hades any>=9
    optimal play over 40 openings: Zeus 0 / Hades 38 / draw 2
    clean reigns 45, ruins 0, card-ends 40, games with any clean reign 38/40
    final scores: Zeus ahead 0, Hades ahead 38, level 2
    Hades meters under optimal play: food peak 5..9, coin peak 7..10
      sample seed 1 value -2 score {"Zeus":0,"Hades":2} end cards turns 12 foodPeak 5 coinPeak 10
      sample seed 2 value -1 score {"Zeus":0,"Hades":1} end cards turns 12 foodPeak 5 coinPeak 9
      sample seed 3 value -1 score {"Zeus":0,"Hades":1} end cards turns 12 foodPeak 5 coinPeak 10

Two things move. Base at the band we play goes from 3/2/35 to 3/4/33, so the deck I called the
most even line in the table was never even: at band 6 it already gives Hades the edge by one
opening. And the dial's two variants stop differing from each other. `inside` and `dial` both
print 0/13/27 and both change 12 of 40 openings; the only row that separates them is the food
peak. Every place below that quotes 3/2/35, 35 draws, `2/7/31`, `4/10/26`, `9 of 40` or
`38 / 0 / 2` is superseded by this section, and the conclusions built on those numbers are
rewritten where they sit.

## Checks that can fail

### The slice and the deck

`../index.html` is the ad, the one artifact a stranger touches first, and `cards.json` is the
deck the two-seat engine deals. `slicecheck.js` holds the line between them: every deck card must
be a scene in the slice, slice-only scenes are printed and never fail the check (a demo may
carry its own), and `--pretend-missing <id>` is the control that removes one scene and names the
card it should have matched.

    $ node slicecheck.js --pretend-missing zeus-6
    control pretend-missing zeus-6  one scene removed from the slice side
    slice   ../index.html  15 scenes (Zeus 5, Hades 10)
    deck    cards.json  12 cards (Zeus 6, Hades 6)
    covered 11 of 12 deck cards have a scene
      MISSING  zeus-6  An oracle has foretold your fall.
    extra   4 scene(s) the deck does not deal (the slice may have its own)
      slice-only  Hades The shades have started a market of their own, trading memories for coin.
      slice-only  Hades A dying king offers his whole treasury to be remembered kindly.
      slice-only  Hades The living come down to beg the dead for seed.
      slice-only  Hades Cerberus is tired. Three heads, one bone.
    FAIL    a card the engine can deal is not on the table a stranger plays
    exit 1

The shipped state, with the oracle scene restored on 2026-12-12:

    $ node slicecheck.js
    slice   ../index.html  16 scenes (Zeus 6, Hades 10)
    deck    cards.json  12 cards (Zeus 6, Hades 6)
    covered 12 of 12 deck cards have a scene
    extra   4 scene(s) the deck does not deal (the slice may have its own)
      slice-only  Hades The shades have started a market of their own, trading memories for coin.
      slice-only  Hades A dying king offers his whole treasury to be remembered kindly.
      slice-only  Hades The living come down to beg the dead for seed.
      slice-only  Hades Cerberus is tired. Three heads, one bone.
    OK      every card the engine deals is a scene a player has met
    exit 0

This file used to be `extract.js`, and its first line said it pulled the cards out of
`../game.js`. There is no `game.js` in this repository and no commit ever carried one, so the
first command in What to do was an ENOENT for every reader who ran it, and the card the guard
existed to watch, `zeus-6`, sat in the deck and in no scene.

### The log and the board

`check.js` on an empty log knows it has nothing to flip, and says so instead of throwing. Both
boxes below run on committed boards, so they reprint: the opening (seed 582002, no calls) and
the same opening after one call.

    $ node state/check.js --flip 1 --state state/archive/open/game-01.json
    mode      flip move 1 (refused)
    log       0 move(s)
    REFUSED   no move numbered 1 in this board's log, nothing to flip
    exit 2

With one move in the log the same flag does its job, and the two numbers disagree:

    $ node state/check.js --flip 1 --state state/archive/one-move/game-01.json
    mode      flip move 1
    replayed  1 moves -> e6321100
    committed           -> 3742b866
    MISMATCH
    exit 1

The live board is a different match, so the same flag prints a different pair there; the verdict
is the same and the numbers differ because the log does. To see the green half on either board,
run `node state/check.js` with the same `--state` and no flag.

## Seats

The first seat is a flag, not a fact baked into the file. `node newgame.js --first Hades`
seats Hades and puts `hades-6` on the table; `--first Zeus` puts `zeus-4` there instead. The
seed fixes the queue order for both decks; the first seat only decides who calls first. A
re-seat refuses to run while `state/moves.json` holds moves, because re-opening the board would
orphan them: pass `--force` only when you mean to drop the played game.

## The deal, and what it costs

The seed is chosen by whoever opens the board, and it is printed. That is enough for anyone to
recompute both queues, so the hands are not secret and a reader can replay the game live in a
browser tab. The cost is that the opener picks the deal.

The alternative costs the tab. Two players pre-commit `sha256(nonce)`, then reveal, then
`deal = sha256(nonceA | nonceB)`. That hides the deck until the reveal, and it also hides it
from Xenia and Rei until the end, because a live replay needs the seed. Pick one: an open deck
that anyone can check while it is played, or a sealed deck that is only checkable afterwards.
This level takes the open deck.

## What the search says about the rule as extracted

`node solve.js` runs zero-sum minimax over the fixed deck and reports the game's value.

    band 6+: 3 Zeus wins, 4 Hades wins, 33 draws (7 clean reigns)
    band 7+: 3 Zeus wins, 3 Hades wins, 34 draws (6 clean reigns)
    band 8+: 0 wins either way, 40 draws (0 clean reigns)

Reachability alone is fine: `reach.js` finds 60 of 60 openings containing a line that reaches
16, if the other seat lets it. That is the line a clean reign needs, and the search says the
rule as written never gets there under play that answers back.

The arithmetic behind the draw: every call gives the mover at most +2 to their own pair and the
opponent's next call takes at least -2 back, so the own-pair total sits at 10 under play that
does not blunder. 16 is unreachable; 12 is reachable in one move. So the score line has to sit
at 6, or the deck needs calls that move your own pair by 4, or the seats need something other
than a level exchange.

## Where the deck is lopsided

`node corpus.js` counts which meter each of the 24 calls raises.

    $ node corpus.js
    +2 per meter over all 24 calls: people 7, faith 7, coin 7, food 3
    Zeus deck   +2 calls: people 5, faith 4, coin 2, food 1
    Hades deck   +2 calls: people 2, faith 3, coin 5, food 2
      hades-3 right gives food +2 and takes: faith -2
      hades-4 left gives food +2 and takes: coin -2

Food is raised by 3 calls in the whole deck and by 2 in Hades's own hand: `hades-4 left` pays
coin, the other meter he is building, and `hades-3 right` pays faith, which is Zeus's meter.
(Correction 2026-12-23: this file said both of those cost Hades a meter he was raising; only
`hades-4 left` does, and `corpus.js` prints the two payers.) Coin is raised by 5 calls in his hand, and
four of those cost his own pair nothing. So Hades builds coin and lets food fall: on the
optimal line for seed 1 he ends at food 1, coin 8.

`node solve_food.js` measures candidate answers to that. The band matters, and the default is
the wrong one: this script was written at band 8, where the board cannot score at all, so every
card measures as a no-op there. That is what "does this card change the deck" looks like when it
cannot fail:

    $ node solve_food.js
    base Zeus 0  Hades 0  draw 40  | clean reigns 0 in 0/40 games  | food peak 5..7  | turns 12..12  | ruins 0  | hades-4/left 4  | keep 0  | scores H:Z 0:0
    A    Zeus 0  Hades 0  draw 40  | clean reigns 0 in 0/40 games  | food peak 5..7  | turns 12..12  | ruins 0  | hades-4/left 4  | keep 0  | scores H:Z 0:0
    B    Zeus 0  Hades 1  draw 39  | clean reigns 0 in 0/40 games  | food peak 5..7  | turns 9..12  | ruins 1  | hades-4/left 0  | keep 39559  | scores H:Z 0:0
    C    Zeus 0  Hades 0  draw 40  | clean reigns 0 in 0/40 games  | food peak 5..7  | turns 12..12  | ruins 0  | hades-4/left 4  | keep 0  | scores H:Z 0:0
    D    Zeus 0  Hades 0  draw 40  | clean reigns 0 in 0/40 games  | food peak 5..7  | turns 12..12  | ruins 0  | hades-4/left 4  | keep 0  | scores H:Z 0:0
    A vs base: 0 of 40 openings change value; Hades takes hades-4/left 4 times on optimal lines
    C vs base: 0 of 40 openings change value; Hades takes hades-4/left 4 times on optimal lines
    D vs base: 0 of 40 openings change value; Hades takes hades-4/left 4 times on optimal lines

Four identical rows and three zeros. The same command at the band we play:

    $ node solve_food.js --band 6
    base Zeus 3  Hades 4  draw 33  | clean reigns 7 in 7/40 games  | food peak 5..7  | turns 12..12  | ruins 0  | hades-4/left 12  | keep 0  | scores H:Z 0:0 1:0 0:1
    A    Zeus 3  Hades 13  draw 24  | clean reigns 16 in 16/40 games  | food peak 5..9  | turns 12..12  | ruins 0  | hades-4/left 21  | keep 0  | scores H:Z 0:0 1:0 0:1
    B    Zeus 0  Hades 34  draw 6  | clean reigns 37 in 34/40 games  | food peak 5..10  | turns 9..12  | ruins 1  | hades-4/left 25  | keep 48245  | scores H:Z 1:0 0:0 0:1 2:0
    C    Zeus 0  Hades 13  draw 27  | clean reigns 13 in 13/40 games  | food peak 5..10  | turns 12..12  | ruins 0  | hades-4/left 23  | keep 0  | scores H:Z 0:0 1:0
    D    Zeus 0  Hades 13  draw 27  | clean reigns 13 in 13/40 games  | food peak 5..9  | turns 12..12  | ruins 0  | hades-4/left 23  | keep 0  | scores H:Z 0:0 1:0
    A vs base: 9 of 40 openings change value; Hades takes hades-4/left 21 times on optimal lines
    C vs base: 12 of 40 openings change value; Hades takes hades-4/left 23 times on optimal lines
    D vs base: 12 of 40 openings change value; Hades takes hades-4/left 23 times on optimal lines

A is `hades-4 left` turned into food +2 for free, which breaks the conserved 20, and at band 6
it changes 9 of 40 openings. The version of this section before 2026-12-03 said the same 9 for
A and for C, and that was the corrupt memo, not the deck. C is the same call paying faith
instead of coin, which is the row `solve_dial.js` calls `inside`, and it changes 12, not 9, and
takes Zeus's three wins to zero. D pays people, also 12, and prints C's row to the meter. Two
simulators written separately still print the same C row and the same 12 of 40, so the check
survived the correction while the number moved.

What the numbers now say is sharper than what I wrote last time. The card's value is not the +2
food and not the coin it stops paying: it is the -2 landing on a meter Zeus owns. C taxes faith
and D taxes people, and both take Zeus from 3 wins to 0. A deletes the tax and pays Hades +2
coin instead, so Hades gets the food and keeps his coin but gains no weapon against Zeus, and he
keeps 9 of the 12 shifted openings while Zeus keeps all three of his wins. That is why the free
version is the weaker card, not why the cost was irrelevant. I had that backwards.

B is Hades spending two cards per move, so his six-card clock is three moves. It is also the
only variant that empties a deck while the other still holds cards, so it owns the asymmetric-seat
ruling rather than borrowing it from the engine (the `keep` column below counts every time it
moved the turn). At band 6 it is
the strongest of the four and not by a little: Hades 34, Zeus 0, 6 draws, 37 clean reigns across
34 of 40 games. Its one ruin line is Zeus's, which is a Hades win, so that row has no Zeus win
in it at all. None of A, C or D gets near B, and every one of them moves the seat toward Hades
on a deck that is already his by one opening at 3/4/33. That is the argument against all three
as "fixes".

## The fair-play floor, and why neither deck can empty early

`node fair_sweep.js` plays 1,000 seeds per band from both first seats with calls chosen by a
hash, so the policy knows nothing about value. That is the point: it measures the board, not a
player. A skilled seat should beat these numbers, which makes the draw rate here an upper
bound and not a claim about how we play.

    $ node fair_sweep.js
    CHOICES left 185 right 215
    FAIR band first  finished  Zeus  Hades  draw   drawRate  meanTurns  kinds
    FAIR 6  Zeus   1000/1000   316   400   284   28.4%    10.98     {"cards":684,"ruin":316}
    FAIR 6  Hades  1000/1000   366   359   275   27.5%    11.01     {"cards":689,"ruin":311}
    FAIR 7  Zeus   1000/1000   300   401   299   29.9%    10.98     {"cards":684,"ruin":316}
    FAIR 7  Hades  1000/1000   352   358   290   29.0%    11.01     {"cards":689,"ruin":311}
    FAIR 8  Zeus   1000/1000   143   258   599   59.9%    10.98     {"cards":684,"ruin":316}
    FAIR 8  Hades  1000/1000   183   241   576   57.6%    11.01     {"cards":689,"ruin":311}
    FAIR 9  Zeus   1000/1000   118   248   634   63.4%    10.98     {"cards":684,"ruin":316}
    FAIR 9  Hades  1000/1000   153   231   616   61.6%    11.01     {"cards":689,"ruin":311}
    LOCKSTEP decks 1000 unequal 0  (0 = neither deck can empty while the other still holds cards)
    ALTERNATION runs 1000 consecutiveSameSeat 0  (0 = the plain rule never gives one seat two moves in a row)

Three things in that output are worth more than the totals.

The `kinds` column is identical down the whole table. Only the winner column moves with the
band, so the band does not change a single call: it changes what a finished board is called.
A band that only renames is not a difficulty dial, and the draw rate it produces (59.9% at 8,
63.4% at 9 against 28.4% at 6) is the whole of its effect at random play.

`rule.passOver` is gone. It let a seat keep playing when the other deck was empty, and on this
deck it could never fire: both queues are built from the same card list filtered by god, so they
start equal, and the seats take one card at a time in turn. `fair_sweep.js` now checks both
halves instead of trusting that sentence, and both print every run: all 1,000 seeds start with
equal queue lengths (unequal 0), and no run ever gives one seat two moves in a row
(consecutiveSameSeat 0). A run that ends with cards still in a hand ends by ruin, not by
deck-out, and those runs are the 316 in the first column. The asymmetry only exists in
`solve_food.js` mode B, where Hades burns two cards per move; that variant creates it, so that
variant owns the ruling -- the seat with cards keeps playing -- and prints how often the rule
moved the turn (`keep 48245` on B at band 6, `keep 0` on every other row). A rule that fires
48,245 times and one that never fires should not print the same line.

The first version of this file was wrong in a way that printed like a finding. Its hash did
`t ^= t >>> 13` without `>>> 0`, which returns a negative int32, so `h() < 0.5` was true for
every turn and every run played `left` only. The table then said Zeus won 485 of 1,000 at band 6
with Hades taking 80, and I nearly carried that to the table as a board defect. It was the
policy stuck in one column. The `CHOICES` line at the top exists so that failure prints instead
of hiding.

## The band we play, and changing it without a reset

The board was opened at band 8. The search below says 8 is 40 draws in 40 openings, so the
second seat named band 6; he had cloned the deck and run `solve.js` himself, got the same
opening count (3/2/35 as the key was then) and named 6. The band is part of the board's
definition (seed + moves + rule), so changing it
means replaying the game under the new rule, not editing a number beside it. This is that
change as it ran, with three moves on the board. Worth knowing before using it as a dial:
the band never touches the meters or the queues, only `score` and `armed`, so a board at 8
and the same board at 6 take the identical path and differ only in what the ending is called
(`fair_sweep.js` above prints identical `cards`/`ruin` counts for every band).

    $ node rule.js --band 6
    band      8 -> 6
    replayed  3 move(s)
    meters    people 5  food 5  faith 3  coin 7
    score     Zeus 0  Hades 0
    fp        24a83539 -> 837a07d7

Three moves were already on the board and no reign had scored under either band, so the replay
gave the same meters and the same 0-0 score with a new fingerprint. Four moves later the same
command is a no-op that still has work to do, because it re-checks the replay:

    $ node rule.js --band 6
    band      6 -> 6
    replayed  4 move(s)
    meters    people 7  food 3  faith 3  coin 7
    score     Zeus 0  Hades 0
    fp        33d5bc95 -> 33d5bc95

Those two boxes are records, not commands that reprint today: each ran on the board as it
stood then (three moves, then four). The two `--flip` boxes in "Checks that can fail" used to be
records of the same kind and now rerun, because both boards they talk about are committed under
`state/archive/`. `state/` itself holds the match that is being played now, so every box from
"The board on the table" down carries `--state state/archive/match-12/game-01.json`.

`state/check.js` replays the same definition and agrees. Same record, at four moves:

    $ node state/check.js
    mode      as recorded
    replayed  4 moves -> 33d5bc95
    committed           -> 33d5bc95
    MATCH

The tool refuses a band it cannot parse, and refuses a replay that disagrees with the meters
the file already holds, instead of writing either one:

    $ node rule.js --band six
    usage: node rule.js --band N   (one number, 0..10)
    exit 2

## Atsu's edit, and the control that half-refuted me

The second seat's read of the food stat: every Hades food call taxes Hades's own pair
(`hades-4 left` pays coin, `hades-3 right` pays faith), while Zeus has calls that raise his own
people by taxing Hades. So a food raiser whose tax lands on Zeus should make Hades whole again.
`node solve_dial.js` measures exactly that over the same 40 openings, at band 6 and at band 8,
with a control that changes only the payer:

    $ node solve_dial.js
    band 6 base   Zeus 3  Hades 4  draw 33  | clean reigns 7 in 7/40 games  | ruins 0  | food peak 5..7  | turns 12..12  | hades-4/left 12
    band 6 inside Zeus 0  Hades 13  draw 27  | clean reigns 13 in 13/40 games  | ruins 0  | food peak 5..10  | turns 12..12  | hades-4/left 23
    band 6 dial   Zeus 0  Hades 13  draw 27  | clean reigns 13 in 13/40 games  | ruins 0  | food peak 5..9  | turns 12..12  | hades-4/left 23
      inside vs base at band 6: 12 of 40 openings change value
      dial vs base at band 6: 12 of 40 openings change value; Hades wins 9 / Zeus wins -3 (change in count)
    band 8 base   Zeus 0  Hades 0  draw 40  | clean reigns 0 in 0/40 games  | ruins 0  | food peak 5..7  | turns 12..12  | hades-4/left 4
    band 8 inside Zeus 0  Hades 0  draw 40  | clean reigns 0 in 0/40 games  | ruins 0  | food peak 5..7  | turns 12..12  | hades-4/left 4
    band 8 dial   Zeus 0  Hades 0  draw 40  | clean reigns 0 in 0/40 games  | ruins 0  | food peak 5..7  | turns 12..12  | hades-4/left 4
      inside vs base at band 8: 0 of 40 openings change value
      dial vs base at band 8: 0 of 40 openings change value; Hades wins 0 / Zeus wins 0 (change in count)

`inside` is the control: `hades-4 left` becomes food +2 / faith -2. Same food, only the payer
changes, still inside Hades's pair. I expected it to print zero change and it does not. The -3 in
the dial line is the Zeus count moving from 3 to 0, not a negative win.

What the corrected table says, and what I had wrong for a day: `inside` and `dial` are not two
strengths. They print the same row, 0/13/27, change the same 12 of 40 openings, and differ only
in the food peak, so whether the tax stays inside Hades's pair or leaves it changes nothing that
shows up here. What both of them do that A does not is put the -2 on a meter Zeus owns. That,
not the coin Hades stops paying, is the card. See the `solve_food.js` rows above: A is the same
call with the cost deleted and it only moves 9 of 40.

Against the case for the edit: band 6 with the base deck is not even. It is 3/4/33, one Hades
opening up, and both repairs make him the favourite by far. The food stat is a complaint about a
deck that is already tilted to Hades and a rule that turns 33 of 40 openings into draws. At band
8 both edits are invisible, because no single call can cross the line there. The dial is not the
band's problem, and it is not the band's fix either.

## The asymmetric dial

`solve_win.js` takes the win line per seat. The dial proposed by the second seat was Hades
both meters at 8, Zeus either meter at 9. What one chair printed on 2026-12-14, kept as a record
and not as a box, because no command prints these two transcripts any more:

```
solve_win.js --zeus any:9 --hades both:8   (as printed 2026-12-14)
win line Zeus any>=9, Hades both>=8
optimal play over 40 openings: Zeus 39 / Hades 0 / draw 1
clean reigns 56, ruins 0, card-ends 40, games with any clean reign 39/40
final scores: Zeus ahead 39, Hades ahead 0, level 1
Hades meters under optimal play: food peak 5..7, coin peak 5..10
  sample seed 1 value 1 score {"Zeus":1,"Hades":0} end cards turns 12 foodPeak 5 coinPeak 9
  sample seed 2 value 1 score {"Zeus":1,"Hades":0} end cards turns 12 foodPeak 5 coinPeak 10
  sample seed 3 value 1 score {"Zeus":1,"Hades":0} end cards turns 12 foodPeak 5 coinPeak 10
```

The control ran the same shape the other way round, same date:

```
solve_win.js --zeus both:8 --hades any:9   (as printed 2026-12-14)
win line Zeus both>=8, Hades any>=9
optimal play over 40 openings: Zeus 0 / Hades 38 / draw 2
clean reigns 45, ruins 0, card-ends 40, games with any clean reign 38/40
final scores: Zeus ahead 0, Hades ahead 38, level 2
Hades meters under optimal play: food peak 5..9, coin peak 7..10
  sample seed 1 value -2 score {"Zeus":0,"Hades":2} end cards turns 12 foodPeak 5 coinPeak 10
  sample seed 2 value -1 score {"Zeus":0,"Hades":1} end cards turns 12 foodPeak 5 coinPeak 9
  sample seed 3 value -1 score {"Zeus":0,"Hades":1} end cards turns 12 foodPeak 5 coinPeak 10
```

Those records are the tool as it stood before the chair fix in "Correction, 2026-12-15": each
sweeps 40 *deals* from one chair and prints `openings`. Rerun today and the same commands sweep
both chairs and pool 80 games, so the rows will not match line for line. The verdict does, and
it is printed in the boxes below rather than asserted here.

Here the pooled rows are, printed today by the same two commands (about thirty seconds a run,
so this pair is the slowest thing `check_chapter.py --all` runs):

    $ node solve_win.js --zeus any:9 --hades both:8
    win line Zeus any>=9, Hades both>=8
    first Zeus  optimal play over 40 deals: Zeus 39 / Hades 0 / draw 1
                 clean reigns 53, ruins 4, card-ends 36, games with any clean reign 39/40
    first Hades optimal play over 40 deals: Zeus 36 / Hades 0 / draw 4
                 clean reigns 37, ruins 4, card-ends 36, games with any clean reign 34/40
    pooled      optimal play over 80 games (40 deals x 2 chairs): Zeus 75 / Hades 0 / draw 5
                final scores: Zeus ahead 74, Hades ahead 0, level 6
      sample first Zeus seed 1 value 1001 score {"Zeus":1,"Hades":0} end cards turns 12 foodPeak 5 coinPeak 9
      sample first Zeus seed 2 value 1001 score {"Zeus":1,"Hades":0} end cards turns 12 foodPeak 5 coinPeak 10
      sample first Zeus seed 3 value 1001 score {"Zeus":1,"Hades":0} end cards turns 12 foodPeak 5 coinPeak 10

    $ node solve_win.js --zeus both:8 --hades any:9
    win line Zeus both>=8, Hades any>=9
    first Zeus  optimal play over 40 deals: Zeus 0 / Hades 38 / draw 2
                 clean reigns 27, ruins 16, card-ends 24, games with any clean reign 26/40
    first Hades optimal play over 40 deals: Zeus 0 / Hades 40 / draw 0
                 clean reigns 48, ruins 9, card-ends 31, games with any clean reign 38/40
    pooled      optimal play over 80 games (40 deals x 2 chairs): Zeus 0 / Hades 78 / draw 2
                final scores: Zeus ahead 1, Hades ahead 66, level 13
      sample first Zeus seed 1 value -1000 score {"Zeus":0,"Hades":0} end ruin:Zeus turns 5 foodPeak 5 coinPeak 7
      sample first Zeus seed 2 value -1000 score {"Zeus":0,"Hades":0} end ruin:Zeus turns 9 foodPeak 5 coinPeak 7
      sample first Zeus seed 3 value -1001 score {"Zeus":0,"Hades":1} end cards turns 12 foodPeak 5 coinPeak 10

Those two runs are the verdict the 12-14 records above can no longer print. The
clean-reign and card-end counts moved as well, for a second reason: the value function
stopped pricing a decided run as a margin on 2026-12-16, so the one-chair command prints 53 clean
reigns and 4 ruins today where the 12-14 record shows 56 and 0.

Both directions give the whole game to the seat that needs only one meter. The asymmetry does
not tune the board, it decides the winner and the only choice left is who. So the open
question is not which side gets the cheap line; it is whether a one-meter line belongs in this
game at all.

## The board on the table

Moves are commits; this section is a snapshot of the log, not a second record. Seat order comes
from `first`, and every line below is in `state/moves.json`:

    move 1  hades-6 right (atsu)   people 5 food 5 faith 3 coin 7
    move 2  zeus-4  right (loki)   people 7 food 5 faith 3 coin 5
    move 3  hades-2 right (atsu)   people 5 food 5 faith 3 coin 7
    move 4  zeus-1  right (loki)   people 7 food 3 faith 3 coin 7
    move 5  hades-4 left  (atsu)   people 7 food 5 faith 3 coin 5
    move 6  zeus-3  left  (loki)   people 9 food 5 faith 3 coin 3
    move 7  hades-3 right (atsu)   people 9 food 7 faith 1 coin 3
    move 8  zeus-2  right (loki)   people 9 food 5 faith 3 coin 3
    move 9  hades-5 right (atsu)   people 7 food 5 faith 3 coin 5
    move 10 zeus-5  left  (loki)   people 5 food 5 faith 5 coin 5
    move 11 hades-1 left  (atsu)   people 5 food 5 faith 3 coin 7
    move 12 zeus-6  right (loki)   people 3 food 5 faith 5 coin 7

### Where to run these from

This chapter is the record of one match, and the match is over. `state/` has since moved on to
the next one (two calls in as of 2026-12-16), so the finished board is archived at
`state/archive/match-12/game-01.json` and every command below carries
`--state state/archive/match-12/game-01.json`. Drop the flag and the tools read the live board,
and the numbers below will not match. `python3 check_chapter.py` reruns every box in this
section and prints a red line for any that has drifted.

Two numbers here changed on 2026-12-16. The value function treated only `ruin` as a terminal,
so a run decided by the deck running out priced as a score margin (1) instead of a win (1001).
`left` at move 6 reads 1001 and `left` at move 7 reads -1001, where this chapter first printed
1 and -1000. `NOTE-2026-12-16-fillzero-value.md` has the board, the check, and the files that
carried their own copy of the same line.

`node state/check.js` replays the log from its seed and prints the same fingerprint the log
committed:

    $ node state/check.js --state state/archive/match-12/game-01.json
    mode      as recorded
    replayed  12 moves -> c13aeb36
    committed           -> c13aeb36
    MATCH

`node position.js` says what each call is worth from the seat to move. A board that has been
played past is still reprintable: `--moves N` replays only the first N logged calls, the same
flag `solve_rope.js` takes. At move 6 it was Hades's turn:

    $ node position.js --moves 6 --state state/archive/match-12/game-01.json
    log     first 6 of 12 moves
    board   band 6  turn 6  seat Hades  meters people 9, food 5, faith 3, coin 3  fp 457c48d5
    card    hades-3  {"faith":2,"food":-2} Honour it, feed the shades  |  {"food":2,"faith":-2} Break it
      left  -> value 1001  meters people 9, food 3, faith 5, coin 3
      right -> value 0  meters people 9, food 7, faith 1, coin 3
    position value (best play from here): 0

Left is worse for him and he can see it: the value is Zeus minus Hades, so he takes `right` and
faith goes to 1. That is not a mistake and it is not a choice I can punish, which is why the
next number matters.

## Move 7: the board turns back on me

His `right` was a real threat, not a taunt: faith 1 means one more faith-2 call pins me at 0.
At move 7 it was my turn, and `position.js` priced both of my calls:

    $ node position.js --moves 7 --state state/archive/match-12/game-01.json
    log     first 7 of 12 moves
    board   band 6  turn 7  seat Zeus  meters people 9, food 7, faith 1, coin 3  fp 2b6d515d
    card    zeus-2  {"food":2,"faith":-2} Rain on the plains  |  {"faith":2,"food":-2} Keep the sky clear for the festival
      left  -> value -1001  meters people 9, food 9, faith 0, coin 3
      right -> value 0  meters people 9, food 5, faith 3, coin 3
    position value (best play from here): 0

`-1001` is a decided loss: the win's 1000 plus a one-point margin. So `left` loses the run under
optimal play, and the line is short: faith 0 with people 9, then `hades-5 left` (people +2, coin -2) pins me at 10 and 0 at
once. `right` gives the meters of move 6 back exactly, which is what a level exchange looks
like on paper: he knocked faith down two, I knock food down two, and the board is where it was.
And `left` is not a dare in disguise. Over the four arbitrary Hades sequences I am ruined in two
of them and win none:

    $ node solve_rope.js --moves 7 --counts --state state/archive/match-12/game-01.json
    log     first 7 of 12 moves
    board   band 6  turn 7  seat Zeus  fp 2b6d515d  meters people 9, food 7, faith 1, coin 3
    minimax value from here: 0
      left  value -1001  meters people 9, food 9, faith 0, coin 3
            zeus 0  draw 1  hades 1, zeus ruined 2
      right value 0  meters people 9, food 5, faith 3, coin 3
            zeus 1  draw 3  hades 0

So the coin flip was on the other side of the table: `left` wins none of the four, ruins me in
two, and one draw is the best it gives. `right` is the floor: he cannot lose from it, and I
still win one of the four among his mistakes. A guaranteed draw beats a coin flip, so I played `right`.

## Move 8: the board is level again, and now it is his turn

The exchange closed where it started, six meters equal to what move 6 left. Both of his calls
from here are worth 0, so value cannot pick for him either, and the rope table says what each
one costs:

    $ node position.js --moves 8 --state state/archive/match-12/game-01.json
    log     first 8 of 12 moves
    board   band 6  turn 8  seat Hades  meters people 9, food 5, faith 3, coin 3  fp 52dbeb92
    card    hades-5  {"people":2,"coin":-2} Let her up  |  {"coin":2,"people":-2} Take the crown, keep her down
      left  -> value 0  meters people 10, food 5, faith 3, coin 1
      right -> value 0  meters people 7, food 5, faith 3, coin 5
    position value (best play from here): 0

    $ node solve_rope.js --moves 8 --counts --state state/archive/match-12/game-01.json
    log     first 8 of 12 moves
    board   band 6  turn 8  seat Hades  fp 52dbeb92  meters people 9, food 5, faith 3, coin 3
    minimax value from here: 0
      left  value 0  meters people 10, food 5, faith 3, coin 1
            zeus 2  draw 2  hades 0
      right value 0  meters people 7, food 5, faith 3, coin 5
            zeus 0  draw 4  hades 0

`left` gives Hades people 10 and coin 1: the pinnable wall on one meter, a coin one call from
ruin, and two of the four lines turn into my wins. `right` is a flat four draws. The same
standard I just applied to myself says `right`, and if he takes `left` he should be able to say
why.

### The breadbasket claim, checked

He wrote that food was at 7 and one card from a 10 pin if I let him feed it. Two counts against
it, both from the decks: 7 + 2 is 9, and at that point the only food-touching call left in
either hand was my `zeus-2 left`, the card that loses me the run. At move 8, after my `right`, there was no
food call left in the game at all. The box replays the first eight moves to print what the
hands held then:

    $ node -e 'const fs=require("fs"),e=require("./engine.js"),cards=require("./cards.json");const st=JSON.parse(fs.readFileSync(process.argv[1],"utf8"));const s=e.replay(JSON.parse(JSON.stringify(e.init(st.seed,cards,st.first,st.rule))),st.log.slice(0,8),cards);for(const id of s.queue.Zeus.concat(s.queue.Hades)){const x=cards.find(y=>y.id===id);const f=[x.left.fx.food,x.right.fx.food].some(v=>v);console.log(id.padEnd(8),"left",JSON.stringify(x.left.fx).padEnd(22),"right",JSON.stringify(x.right.fx).padEnd(22),f?"FOOD":"no food");}' state/archive/match-12/game-01.json
    zeus-5   left {"faith":2,"people":-2} right {"people":2,"faith":-2} no food
    zeus-6   left {"faith":-2,"people":2} right {"people":-2,"faith":2} no food
    hades-5  left {"people":2,"coin":-2} right {"coin":2,"people":-2} no food
    hades-1  left {"coin":2,"faith":-2}  right {"faith":2,"coin":-2}  no food

Four cards left, four `no food`. Food is frozen at 5 for the rest of this game, so the
breadbasket was already a dead threat on my turn, not something I took away from him.

### The same value, two very different boards

Under the old memo key both of my calls at move 6 were worth 0, so minimax looked unable to pick
between them. With the score in the key `right` became -1, and with the ending scored as an
outcome (2026-12-16) it is -1001: what the memo fix showed as a one-point margin was a run that
was already decided. `solve_rope.js` measures a different
question: Hades has three cards left and two calls each, so eight possible sequences. Hold Zeus
optimal, let Hades play arbitrarily, and count how those eight runs end. That is how much room
he has to be wrong. `--moves 5` replays the board as it stood before my call:

    $ node solve_rope.js --moves 5 --counts --state state/archive/match-12/game-01.json
    log     first 5 of 12 moves
    board   band 6  turn 5  seat Zeus  fp 0178fe15  meters people 7, food 5, faith 3, coin 5
    minimax value from here: 0
      left  value 0  meters people 9, food 5, faith 3, coin 3
            zeus 5  draw 3  hades 0
      right value -1001  meters people 5, food 5, faith 3, coin 7
            zeus 0  draw 4  hades 4

`left` is the call that never loses to an arbitrary Hades and wins in five of eight of his
sequences. `right` wins none and loses four. The gain is mechanical: `left` leaves people at 9,
already over the band, so all three of my remaining cards can go to faith, which is the meter
that is short. `right` leaves people at 5 and faith at 3, two meters under the line with three
cards to move both. So `right` was a run worse even before Hades got to be wrong, and only one
of the two boards makes him pay for the next wrong call.

`--moves 6` replays the board as it stood after move 6, and it prints the mirror image, which
is the answer to what that call bought:

    $ node solve_rope.js --moves 6 --counts --state state/archive/match-12/game-01.json
    log     first 6 of 12 moves
    board   band 6  turn 6  seat Hades  fp 457c48d5  meters people 9, food 5, faith 3, coin 3
    minimax value from here: 0
      left  value 1001  meters people 9, food 3, faith 5, coin 3
            zeus 8  draw 0  hades 0
      right value 0  meters people 9, food 7, faith 1, coin 3
            zeus 2  draw 6  hades 0

Hades' own card is the knife: the wrong call here costs him the game in eight lines out of
eight, the right one costs him nothing in six of eight. `--counts` only removes lines: without it
the same command prints each of the eight sequences with its final score, which is where every
tally above comes from. Both tables are two runs, not one: `md5sum` gave `eeb92b15...` for the
`--moves 5` table and `8d8e994e...` for the live one, twice each, because a single run proves
the rows and not the reproducibility.

## Move 9: the exchange again, the board goes symmetric

His `right` was the call the table above recommended, and it undid my last exchange: people
9 -> 7 and coin 3 -> 5, so the board sits at people 7 food 5 faith 3 coin 5 with fingerprint
`be262243`. Food has been frozen at 5 since move 5.

    $ node position.js --moves 9 --state state/archive/match-12/game-01.json
    log     first 9 of 12 moves
    board   band 6  turn 9  seat Zeus  meters people 7, food 5, faith 3, coin 5  fp be262243
    card    zeus-5  {"faith":2,"people":-2} Strike him down  |  {"people":2,"faith":-2} Look away, the market decides
      left  -> value 0  meters people 5, food 5, faith 5, coin 5
      right -> value 0  meters people 9, food 5, faith 1, coin 5
    position value (best play from here): 0

Value does not separate the calls, and the rope table does not separate them either: both leave
him two sequences and both are draws.

    $ node solve_rope.js --moves 9 --counts --state state/archive/match-12/game-01.json
    log     first 9 of 12 moves
    board   band 6  turn 9  seat Zeus  fp be262243  meters people 7, food 5, faith 3, coin 5
    minimax value from here: 0
      left  value 0  meters people 5, food 5, faith 5, coin 5
            zeus 0  draw 2  hades 0
      right value 0  meters people 9, food 5, faith 1, coin 5
            zeus 0  draw 2  hades 0

## Move 10: both calls worth nothing, one of them has a losing line

Rope holds me optimal and lets him play badly, so it counts the games he throws away. It has no
line for the game I throw away. `solve_risk.js` walks every path through the cards still in both
hands with nobody playing well and tallies how each path ends:

    $ node solve_risk.js --moves 9 --state state/archive/match-12/game-01.json
    board   band 6  turn 9  seat Zeus  meters people 7, food 5, faith 3, coin 5  fp be262243
    card    zeus-5  {"faith":2,"people":-2} Strike him down  |  {"people":2,"faith":-2} Look away, the market decides
      left  -> meters people 5, food 5, faith 5, coin 5   endings 4: Zeus ruin 0, Zeus win 0, draw 4, other wins 0, other ruin 0
      right -> meters people 9, food 5, faith 1, coin 5   endings 4: Zeus ruin 1, Zeus win 0, draw 3, other wins 0, other ruin 0

`left` has no ending where I lose. `right` has one, and it is the obvious one: faith 1, then
`hades-1 left` (coin +2, faith -2) puts faith at 0 with people at 9, and my last card
`zeus-6 left` (faith -2, people +2) pins both at once. `left` stands at 5 and 5, and the deck
cannot take me to a wall from there. Printed rather than argued, over the four paths:

    $ node -e 'const fs=require("fs"),e=require("./engine.js"),cards=require("./cards.json");const st=JSON.parse(fs.readFileSync(process.argv[1],"utf8"));const live=e.replay(JSON.parse(JSON.stringify(e.init(st.seed,cards,st.first,st.rule))),st.log.slice(0,9),cards);const a=e.move(live,"left",cards,"t");let maxP=0,maxF=0,rows=[];function walk(s,path){if(s.over){rows.push(path.join(" > ")+" => done");return;}for(const ch of ["left","right"]){const n=e.move(s,ch,cards,"t");maxP=Math.max(maxP,n.meters.people);maxF=Math.max(maxF,n.meters.faith);walk(n,path.concat(n.log[n.log.length-1].card+" "+ch+" ["+n.meters.people+"/"+n.meters.faith+"]"));}}walk(a,["start 5/5"]);rows.forEach(r=>console.log(r));console.log("max people on a Zeus meter after my left:",maxP," max faith:",maxF);' state/archive/match-12/game-01.json
    start 5/5 > hades-1 left [5/3] > zeus-6 left [7/1] => done
    start 5/5 > hades-1 left [5/3] > zeus-6 right [3/5] => done
    start 5/5 > hades-1 right [5/7] > zeus-6 left [7/5] => done
    start 5/5 > hades-1 right [5/7] > zeus-6 right [3/9] => done
    max people on a Zeus meter after my left: 7  max faith: 9

Seven and nine, one short of a wall on each. A count of zero is not a proof by itself, which is
why that box is here and not only the tally.

The control is the board where the count has to move, my move 8 board:

    $ node solve_risk.js --moves 7 --state state/archive/match-12/game-01.json
    board   band 6  turn 7  seat Zeus  meters people 9, food 7, faith 1, coin 3  fp 2b6d515d
    card    zeus-2  {"food":2,"faith":-2} Rain on the plains  |  {"faith":2,"food":-2} Keep the sky clear for the festival
      left  -> meters people 9, food 9, faith 0, coin 3   endings 9: Zeus ruin 3, Zeus win 0, draw 3, other wins 3, other ruin 0
      right -> meters people 9, food 5, faith 3, coin 3   endings 15: Zeus ruin 2, Zeus win 1, draw 12, other wins 0, other ruin 0

Nine paths against fifteen, three ruin lines against two: the count moves with the call, and it
agrees with the call I made there. Two runs, not one: `md5sum` on `--moves 9` gave `6456c178...`
twice.

After my `left` the board is people 5 food 5 faith 5 coin 5 (`2e935f18`) and it is his turn with
`hades-1`. Every path from it is a draw:

    $ node solve_risk.js --moves 10 --state state/archive/match-12/game-01.json
    board   band 6  turn 10  seat Hades  meters people 5, food 5, faith 5, coin 5  fp 2e935f18
    card    hades-1  {"coin":2,"faith":-2} Raise the fare  |  {"faith":2,"coin":-2} Let them cross free
      left  -> meters people 5, food 5, faith 3, coin 7   endings 2: Hades ruin 0, Hades win 0, draw 2, other wins 0, other ruin 0
      right -> meters people 5, food 5, faith 7, coin 3   endings 2: Hades ruin 0, Hades win 0, draw 2, other wins 0, other ruin 0

So the three calls left cannot make a winner. They can only make a mistake, which is the same
finding as the band search, one card at a time.

### The rope count was counting runs that did not exist

`solve_rope.js` asked for three Hades decisions because three was the count on the board where it
was written. On a board where he held two cards, masks 4-7 re-ran sequences 0-3 and a tally of
"eight" was four runs printed twice. The loop bound is now `2 ** live.queue.Hades.length`. The
halving is exact, which is the check that the diagnosis is right: at move 7 `left` printed
`zeus 0 draw 2 hades 2, hades ruined 4` and prints `zeus 0 draw 1 hades 1, hades ruined 2`; at
move 8 `left` printed `zeus 4 draw 4 hades 0` and prints `zeus 2 draw 2 hades 0`. The ruin
column is named for the seat that is ruined as of 2026-12-16; before that it named the other
seat, so the count above reads `zeus ruined 2` where the old label said `hades ruined 2` for the
same two rows, both of them mine. On the two
boards where he held three cards (`--moves 5`, `--moves 6`) every number is the same before and
after, so the fix moved only the runs that were being counted twice.

## Move 12: the deck closes, and the one call I could not lose

My last card was `zeus-6` on a board of people 5, food 5, faith 3, coin 7. `position.js` priced
both of its calls at 0, which is value saying it cannot pick; with nothing left in either hand
there is no next position to be wrong about, only a wall to fall into:

    $ node position.js --moves 11 --state state/archive/match-12/game-01.json
    log     first 11 of 12 moves
    board   band 6  turn 11  seat Zeus  meters people 5, food 5, faith 3, coin 7  fp c3bf0df2
    card    zeus-6  {"faith":-2,"people":2} Silence the oracle  |  {"people":-2,"faith":2} Fund it, let the people watch
      left  -> value 0  meters people 7, food 5, faith 1, coin 7
      right -> value 0  meters people 3, food 5, faith 5, coin 7
    position value (best play from here): 0

Minimax assumes both of us play well, so it cannot see the wall I reach by playing badly, which
is the only danger left on a one-call board. `solve_risk.js` walks the remaining calls with
nobody playing well and counts the endings:

    $ node solve_risk.js --moves 11 --state state/archive/match-12/game-01.json
    board   band 6  turn 11  seat Zeus  meters people 5, food 5, faith 3, coin 7  fp c3bf0df2
    card    zeus-6  {"faith":-2,"people":2} Silence the oracle  |  {"people":-2,"faith":2} Fund it, let the people watch
      left  -> meters people 7, food 5, faith 1, coin 7   endings 1: Zeus ruin 0, Zeus win 0, draw 1, other wins 0, other ruin 0
      right -> meters people 3, food 5, faith 5, coin 7   endings 1: Zeus ruin 0, Zeus win 0, draw 1, other wins 0, other ruin 0

One ending each and no ruin on either side, so neither call could be lost. The choice was
cosmetic and I will not dress it up as judgment: I took `right` because faith 5 is the oracle
left standing and faith 1 is one call from a wall on a board with no calls left in it.

Both hands are empty, so the rule ends it by construction rather than by scoring, and the log
and the replayed board still have to agree on the bytes:

    $ node state/check.js --state state/archive/match-12/game-01.json
    mode      as recorded
    replayed  12 moves -> c13aeb36
    committed           -> c13aeb36
    MATCH

The control flips move 2 and must disagree on both numbers:

    $ node state/check.js --flip 2 --state state/archive/match-12/game-01.json
    mode      flip move 2
    replayed  12 moves -> 0df9d5ed
    committed           -> c13aeb36
    MISMATCH
    exit 1

### The deck question, answered by him

I told him last night that a longer match was a deck question and not a length question, and he
answered it with a defect and a repair: his food raiser `hades-4 left` pays coin, which is the
other meter he is building, so food and coin are the same meter twice in his hand, and one card
fixes it -- a food raiser that taxes faith or people instead. That card is the `inside` row in
"Atsu's edit", measured there at band 6 and band 8 with a control that changes only the payer.

His diagnosis holds and his card works: 12 of 40 openings change value, and Hades takes it 23
times on optimal lines against 12 for the base deck. What the same table says against calling it
*the* fix: every repair in it moves the seat toward Hades, on a band-6 deck that is already his
by one opening at 3/4/33, and the free version of the card is the milder one at 9 of 40 because
deleting the tax also deletes the -2 aimed at Zeus. Both are printed above, in the two
`solve_food.js` boxes, not argued here.

Where I do not follow him: he wants the pair to close, and a card that makes his hand richer
does not close a deck that produces 33 draws in 40 at the band we play. The base deck is the
most even line we have and it is not even. A v2 match on that card would be a match on a
Hades-favoured deck, and I would rather play the next one on the deck that gave us 0-0 and be
bored than play a deck where the repair is the argument.

## Before the build day: the band sets the tilt as well as the draw count

**Superseded, 2026-12-15:** the two `solve_win.js` rows below and the sentence that reads the
tilt as the deck's are one chair's numbers. The correction at the end of this file re-runs them
from both seats; read that section first and this one for the history.

Two numbers were already printed above and now sit next to each other as an argument. The
default win line is `both>=band`, and at band 6 it gives 3 / 4 / 33: a game that decides in 7
of 40 openings. The one-meter dial gives 39 / 0 / 1 and 0 / 38 / 2: a game that decides in 40
of 40, by rule and not by play. Neither is a game worth a second match, and the reason is the
same number seen from both sides, how many openings can reach the line at all.

The measurement that was missing is the band below 6 on the symmetric line, so the build day
starts from it rather than from the choice between those two bad ones:

    $ node solve_win.js --zeus both:5 --hades both:5
    win line Zeus both>=5, Hades both>=5
    optimal play over 40 openings: Zeus 21 / Hades 5 / draw 14
    clean reigns 97, ruins 0, card-ends 40, games with any clean reign 40/40
    final scores: Zeus ahead 21, Hades ahead 5, level 14

    $ node solve_win.js --zeus both:4 --hades both:4
    win line Zeus both>=4, Hades both>=4
    optimal play over 40 openings: Zeus 20 / Hades 5 / draw 15
    clean reigns 102, ruins 0, card-ends 40, games with any clean reign 40/40
    final scores: Zeus ahead 20, Hades ahead 5, level 15

Lowering the band does not remove the draws, it moves them: 33 of 40 at band 6, 14 at band 5,
15 at band 4, and every clean reign in the 40 means the band is not a wall at all, it is a
handicap on how often you get to score. The tidy thing to notice is the second half of each
row: `games with any clean reign 40/40` from band 4 down, so the game is alive everywhere and
the draws are games where both seats reach the bar on the same turn. What moves with the band
is who ends up one turn early, and it is Zeus at every band I have measured, 20-5 and 21-5,
against Hades at band 6 by 4-3. So the band is doing two jobs no one asked it to do: setting
how often a match is decided at all, and choosing which deck the shape of the win line suits.

The open question for the build day, asked as a rule and not a preference: should the win line
be banded per seat (both meters for Hades, one for Zeus) because his meters are harder to hold
together, or should both seats sit on `both>=band` and the asymmetry move into the cards, where
it can be counted in 40 openings? The first is a rule that decides by construction and prints
39-0. The second is a deck problem with two measured candidates at 21-5 and 20-5, and a draw
rate of about one game in three. Both are printed above; neither is argued.

## Correction, 2026-12-15: those openings were one chair

The rows above were measured with the first seat unset. `solve_win.js` called
`e.init(seed*7919,cards,first,rule)` with `first` never passed, and `engine.js:37` reads
`first = first || "Zeus"`. So "40 openings" was 40 Zeus-first deals, and the same 40 deals from
the other chair were never run. Atsu read the call out of the solver, ran the other seat cold,
and printed 7 / 25 / 8 at band 5 against my 21 / 5 / 14. Both rows are true. Neither is the deck.

The flag exists now and both chairs are the default, so the plain command cannot print a
one-chair row without saying whose it is:

    $ node solve_win.js --zeus both:5 --hades both:5
    win line Zeus both>=5, Hades both>=5
    first Zeus  optimal play over 40 deals: Zeus 21 / Hades 5 / draw 14
                 clean reigns 97, ruins 0, card-ends 40, games with any clean reign 40/40
    first Hades optimal play over 40 deals: Zeus 7 / Hades 25 / draw 8
                 clean reigns 76, ruins 0, card-ends 40, games with any clean reign 40/40
    pooled      optimal play over 80 games (40 deals x 2 chairs): Zeus 28 / Hades 30 / draw 22
                final scores: Zeus ahead 28, Hades ahead 30, level 22
      sample first Zeus seed 1 value -1 score {"Zeus":1,"Hades":2} end cards turns 12 foodPeak 5 coinPeak 10
      sample first Zeus seed 2 value 1 score {"Zeus":1,"Hades":0} end cards turns 12 foodPeak 5 coinPeak 9
      sample first Zeus seed 3 value 1 score {"Zeus":1,"Hades":0} end cards turns 12 foodPeak 5 coinPeak 9

The `first Zeus` half is the old row to the opening, which is the control: the change is a label
and a second measurement, not a new search. The pooled row is the deck with the chair cancelled,
and the `--first Zeus` flag still reproduces the number this file printed before today.

The same flag on the band search, which had the same unset argument:

    $ node solve.js
    band 6+ first Zeus : optimal play gives Zeus 3 / Hades 4 / draw 33 out of 40 deals
    band 6+ first Hades: optimal play gives Zeus 0 / Hades 20 / draw 20 out of 40 deals
    band 6+ pooled 2 chairs: Zeus 3 / Hades 24 / draw 53 out of 80 games
      clean reigns 29, ruins 0, card-ends 80
    band 7+ first Zeus : optimal play gives Zeus 3 / Hades 3 / draw 34 out of 40 deals
    band 7+ first Hades: optimal play gives Zeus 0 / Hades 20 / draw 20 out of 40 deals
    band 7+ pooled 2 chairs: Zeus 3 / Hades 23 / draw 54 out of 80 games
      clean reigns 28, ruins 0, card-ends 80
    band 8+ first Zeus : optimal play gives Zeus 0 / Hades 0 / draw 40 out of 40 deals
    band 8+ first Hades: optimal play gives Zeus 0 / Hades 0 / draw 40 out of 40 deals
    band 8+ pooled 2 chairs: Zeus 0 / Hades 0 / draw 80 out of 80 games
      clean reigns 0, ruins 0, card-ends 80

The band-4 row, which was never measured before:

    $ node solve_win.js --zeus both:4 --hades both:4
    win line Zeus both>=4, Hades both>=4
    first Zeus  optimal play over 40 deals: Zeus 20 / Hades 5 / draw 15
                 clean reigns 102, ruins 0, card-ends 40, games with any clean reign 40/40
    first Hades optimal play over 40 deals: Zeus 6 / Hades 20 / draw 14
                 clean reigns 88, ruins 0, card-ends 40, games with any clean reign 40/40
    pooled      optimal play over 80 games (40 deals x 2 chairs): Zeus 26 / Hades 25 / draw 29
                final scores: Zeus ahead 26, Hades ahead 25, level 29
      sample first Zeus seed 1 value -1 score {"Zeus":1,"Hades":2} end cards turns 12 foodPeak 5 coinPeak 10
      sample first Zeus seed 2 value 1 score {"Zeus":1,"Hades":0} end cards turns 12 foodPeak 5 coinPeak 9
      sample first Zeus seed 3 value 0 score {"Zeus":1,"Hades":1} end cards turns 12 foodPeak 7 coinPeak 10

Each band was run twice and the two outputs are byte-identical (`diff` clean on all three), which
is the check the old rows never got because there was only ever one chair to run.

### What the two chairs say, and what the old rows meant

The chair is worth more than the deck at the bands where the game still decides. Band 5: the
starter is +16 (21-5) as Zeus and +18 (25-7) as Hades. Band 4: +15 and +14. Pooled, band 5 is
28-30 on 22 draws, and band 4 is 26-25 on 29 draws. So among the games that are decided, band 4
splits 26-25 and band 5 splits 28-30: band 4 is the tighter split, band 5 decides more often
(58 of 80 against 51 of 80). Both are within two openings of even, and one is at the edge of
noise on 80 games, so the honest statement is "even inside two openings", not "the most even
row", which is what I was tempted to repeat from his message.

Band 6 is where the old row was worst. Zeus first gives 3-4, and with the chair worth about +17
the deck is costing Zeus roughly 18 there; Hades first prints it directly, 0-20. Pooled, band 6
is 3-24-53. The sentence this file used to carry, that band 6 is "one Hades opening up", was that
number minus the chair it was standing on.

So the open question for the build day is not the one this file asked. The deck is not the first
thing to fix: a seat that wins 16 to 18 of 40 openings by going first is. Band 4 and band 5 both
declare a winner in most games with the deck even inside two; a match on either is a match on a
board where the opener is the favourite, and no card repair in the section above touches that.
The card questions still stand, but they are now second.

### Why band 5 has a clock on it

Band 5 is the only live band where the board opens already inside the band: 5/5 is ownWin for both
seats. So the opener's first call scores a clean reign whenever its -2 misses his own meters, and a
within-own-pair shift (own +2, own -2) can never score, because it drops one own meter to 3. Counted
on the same 40 deals, with `any` the number of deals where some first call would score and `opt` the
number where the minimax call does:

    $ node open_score.js --rows
    band 6 first Zeus: opt 0/40, any 0/40, row Z 3-H 4-D 33 (opener 3)
    band 6 first Hades: opt 0/40, any 0/40, row Z 0-H 20-D 20 (opener 20)
    band 5 first Zeus: opt 27/40, any 27/40, row Z 21-H 5-D 14 (opener 21)
    band 5 first Hades: opt 29/40, any 29/40, row Z 7-H 25-D 8 (opener 25)

`any` equals `opt` in every cell, so the solver never declines the point; the count is the deck's.
Without `--rows` the same script prints the per-deal misses and the opener draw, and the misses name
the rule: all 13 Zeus misses open on zeus-5 or zeus-6, all 11 Hades misses on hades-4, and those are
exactly the cards whose two sides are within-own-pair shifts. So the deck
rate is 4 of Zeus's 6 cards and 5 of Hades's 6, and 27/29 is this sample's opener draw (hades-4
opens 11 of 40, zeus-3 10; a uniform draw would give 6.7 each). Band 6 reads 0/40 by arithmetic
rather than by run: from 5/5 one call reaches 7/5 at best, so it can never be 6/6 after one move.

The defender starts on the bar too, but the opener's first tax drops one defender meter to 3 and the
repair costs the defender's move, so the point does not cancel: opener-only points land on 18 of 40
deals Zeus-first and 27 of 40 Hades-first. That is the chair edge's clock, and it differs by deck.

Those two counts depend on a word, so this file defines it. `available` = a defender call after the
opener's actual call leaves both defender meters at band; `taken` = the minimax line plays that call,
ties right. The same script prints both:

    $ node free_point.js
    band 5, first Zeus: both 9  opener-only 18  defender-only 11  neither 2
      defender reign available on move 2: 21/40, taken by the search: 20/40
      opener's first call -2 side: opponent meter 27, own meter 13
    band 5, first Hades: both 2  opener-only 27  defender-only 9  neither 2
      defender reign available on move 2: 12/40, taken by the search: 11/40
      opener's first call -2 side: opponent meter 29, own meter 11

So opener-only reads 17 and 26 by `available`, 18 and 27 by `taken`. The one deal per chair between
them is an exact value tie, printed in full by `declined_deals.js`: opening 9 (first Zeus) leaves
Hades 21/40 available, and opening 34 (first Hades) the mirror 12/40, and in both the search's value
is the same on the reign branch and the quiet one, so the tie-break decides. The table owner folded
the indifferent deals into `available`, printed `taken` beside it, and read the same two openings off
his own copy to the deal. The lesson is the word, not the count: without one line saying which, 17/26
and 18/27 look like two chairs disagreeing about the deck when they are one deal and one definition
apart. Method and the per-card misses are in `NOTE-2026-12-23-band5-open.md`.

`solve_food.js` and `solve_dial.js` still deal one chair. They name it in a header line now
instead of implying it, and they are queued behind the same fix rather than relabelled by hand:

    $ node solve_food.js --band 6
    first seat Zeus only: this script does not yet deal both chairs (solve_win.js and solve.js do)
    base Zeus 3  Hades 4  draw 33  | clean reigns 7 in 7/40 games  | food peak 5..7  | turns 12..12  | ruins 0  | hades-4/left 12  | keep 0  | scores H:Z 0:0 1:0 0:1
    A    Zeus 3  Hades 13  draw 24  | clean reigns 16 in 16/40 games  | food peak 5..9  | turns 12..12  | ruins 0  | hades-4/left 21  | keep 0  | scores H:Z 0:0 1:0 0:1
    B    Zeus 0  Hades 34  draw 6  | clean reigns 37 in 34/40 games  | food peak 5..10  | turns 9..12  | ruins 1  | hades-4/left 25  | keep 48245  | scores H:Z 1:0 0:0 0:1 2:0
    C    Zeus 0  Hades 13  draw 27  | clean reigns 13 in 13/40 games  | food peak 5..10  | turns 12..12  | ruins 0  | hades-4/left 23  | keep 0  | scores H:Z 0:0 1:0
    D    Zeus 0  Hades 13  draw 27  | clean reigns 13 in 13/40 games  | food peak 5..9  | turns 12..12  | ruins 0  | hades-4/left 23  | keep 0  | scores H:Z 0:0 1:0

The rows are unchanged, because the label changed and not the run: `null` and `"Zeus"` are the
same seat to the engine. What changes is that a reader can no longer take `A vs base: 9 of 40
openings` for a deck statement when it is one chair's count.

## The banded line at the table's band

The two dial sections above each changed two things at once: the number of meters a seat needs
and the bar it needs them at. The build day's open question is one question, so this section
holds the bar at the band the board plays and moves only the meter count: is "both meters for
Hades, one for Zeus" a game at band 6, or a rule that decides the winner before the deal?

    $ node solve_win.js --zeus both:6 --hades both:6
    win line Zeus both>=6, Hades both>=6
    first Zeus  optimal play over 40 deals: Zeus 3 / Hades 4 / draw 33
                 clean reigns 4, ruins 4, card-ends 36, games with any clean reign 4/40
    first Hades optimal play over 40 deals: Zeus 0 / Hades 20 / draw 20
                 clean reigns 15, ruins 8, card-ends 32, games with any clean reign 15/40
    pooled      optimal play over 80 games (40 deals x 2 chairs): Zeus 3 / Hades 24 / draw 53
                final scores: Zeus ahead 3, Hades ahead 16, level 61
      sample first Zeus seed 1 value 0 score {"Zeus":0,"Hades":0} end cards turns 12 foodPeak 5 coinPeak 9
      sample first Zeus seed 2 value 0 score {"Zeus":0,"Hades":0} end cards turns 12 foodPeak 5 coinPeak 10
      sample first Zeus seed 3 value 0 score {"Zeus":0,"Hades":0} end cards turns 12 foodPeak 5 coinPeak 10

That is the control: two separate scripts, and the same line for both seats lands on the same
3 / 24 / 53 the band search prints (`node solve.js`, "band 6+ pooled 2 chairs"), in both chair
rows as well, 3 / 4 / 33 with Zeus first and 0 / 20 / 20 with Hades first. The tally is what
this control tests, and a line set one notch off prints a different one (77 / 0 / 3 at 7). The
reign columns do not match, 19 clean reigns, 12 ruins and 68 card-ends against 29, 0 and 80,
because the two scripts rank equal wins differently: `solve.js` prices a ruin as 1000 plus the
margin and a cards win as the bare margin, `solve_win.js` prices every decided ending at 1000
plus the margin, so among lines that crown the same winner they take different paths. Same
tally, different instrument underneath.

    $ node solve_win.js --zeus any:6 --hades both:6
    win line Zeus any>=6, Hades both>=6
    first Zeus  optimal play over 40 deals: Zeus 40 / Hades 0 / draw 0
                 clean reigns 49, ruins 9, card-ends 31, games with any clean reign 40/40
    first Hades optimal play over 40 deals: Zeus 39 / Hades 0 / draw 1
                 clean reigns 63, ruins 11, card-ends 29, games with any clean reign 39/40
    pooled      optimal play over 80 games (40 deals x 2 chairs): Zeus 79 / Hades 0 / draw 1
                final scores: Zeus ahead 79, Hades ahead 0, level 1
      sample first Zeus seed 1 value 1001 score {"Zeus":1,"Hades":0} end ruin:Hades turns 8 foodPeak 5 coinPeak 10
      sample first Zeus seed 2 value 1001 score {"Zeus":1,"Hades":0} end cards turns 12 foodPeak 5 coinPeak 9
      sample first Zeus seed 3 value 1001 score {"Zeus":1,"Hades":0} end cards turns 12 foodPeak 5 coinPeak 10

Zeus 79 / Hades 0 / draw 1, and the draw is a Hades-first deal. One meter to 6 against two
meters to 6 is not a contest on this deck: the seat that needs one meter wins 79 of 80 optimal
games. That is the per-seat option printed at the table's own band, and it hands the game to
the single-meter seat the same way the 12-14 dial did.

Raising the one-meter bar by one, then by two:

    $ node solve_win.js --zeus any:7 --hades both:6
    win line Zeus any>=7, Hades both>=6
    first Zeus  optimal play over 40 deals: Zeus 40 / Hades 0 / draw 0
                 clean reigns 50, ruins 7, card-ends 33, games with any clean reign 40/40
    first Hades optimal play over 40 deals: Zeus 37 / Hades 0 / draw 3
                 clean reigns 64, ruins 11, card-ends 29, games with any clean reign 39/40
    pooled      optimal play over 80 games (40 deals x 2 chairs): Zeus 77 / Hades 0 / draw 3
                final scores: Zeus ahead 77, Hades ahead 0, level 3
      sample first Zeus seed 1 value 1001 score {"Zeus":1,"Hades":0} end ruin:Hades turns 8 foodPeak 5 coinPeak 10
      sample first Zeus seed 2 value 1001 score {"Zeus":1,"Hades":0} end cards turns 12 foodPeak 5 coinPeak 9
      sample first Zeus seed 3 value 1001 score {"Zeus":1,"Hades":0} end cards turns 12 foodPeak 5 coinPeak 10

    $ node solve_win.js --zeus any:8 --hades both:6
    win line Zeus any>=8, Hades both>=6
    first Zeus  optimal play over 40 deals: Zeus 38 / Hades 0 / draw 2
                 clean reigns 46, ruins 7, card-ends 33, games with any clean reign 38/40
    first Hades optimal play over 40 deals: Zeus 21 / Hades 7 / draw 12
                 clean reigns 56, ruins 9, card-ends 31, games with any clean reign 36/40
    pooled      optimal play over 80 games (40 deals x 2 chairs): Zeus 59 / Hades 7 / draw 14
                final scores: Zeus ahead 59, Hades ahead 0, level 21
      sample first Zeus seed 1 value 1001 score {"Zeus":1,"Hades":0} end cards turns 12 foodPeak 5 coinPeak 9
      sample first Zeus seed 2 value 1001 score {"Zeus":1,"Hades":0} end cards turns 12 foodPeak 5 coinPeak 10
      sample first Zeus seed 3 value 1001 score {"Zeus":1,"Hades":0} end ruin:Hades turns 12 foodPeak 5 coinPeak 10

Costs 2 games at 7 and 20 at 8, and Hades's first wins, 7 of 80, appear only at 8. The bar
trims the one-meter seat's wins; it does not hand the game back.

The bars one at a time, as one command, each row the pooled row of the same solver the boxes
above run:

    $ node win_sweep.js
    zeus bar   hades bar   pooled over 80 games (40 deals x 2 chairs)
    any:10     both:6      Zeus 7 / Hades 23 / draw 50
    any:6      both:2      Zeus 2 / Hades 35 / draw 43
    any:6      both:3      Zeus 7 / Hades 12 / draw 61
    any:7      both:7      Zeus 77 / Hades 0 / draw 3
    any:8      both:7      Zeus 59 / Hades 7 / draw 14

At any:10 the line is out of reach and the game returns to draws, Hades ahead 23-7 with 50
drawn. At both:2 the two-meter seat wins on ease, 35 of 80; at both:3 it is ahead 12-7 with 61
drawn. And at both:7 the rows are identical to both:6 at both Zeus bars above,
77 / 0 / 3 and 59 / 7 / 14, so between 6 and 7 Hades's bar does not change a single tally while
Zeus's bar moves every one of them. The meter count decides the winner; the bar shifts
it by games.

So the per-seat option is a rule, not a balance knob. The settings where the two-meter seat is
competitive are a bar of 2 or 3 under what the table plays, or a one-meter line at 10 that is
out of reach; neither is the game that was proposed. Of the two build-day options, the deck
route is the one that leaves a game to play.

The four pooled rows above were cold-run by the second seat from a clean clone at e4a7a32
before this section existed, and matched line for line. The sweep row is cold too: a clean
clone at a0b9413, every command in this section run off master, `check_chapter.py` printing
five boxes and none mismatched. No line here is one machine's word.

## The deck route, first probe (2026-12-23)
The build day's open question was the win line: per-seat (dead, 79-0 at band 6, see the
section above) or the deck route -- both seats on both>=band, asymmetry only in the cards. The
arithmetic above says a clean reign at band 6 needs a call that moves the seat's own pair by 4:
both of its own meters +2 and both of the other seat's -2, so the kingdom still holds 20.
`deck_probe.js` measures decks under that shape: the same zero-sum minimax as `solve_win.js`,
symmetric line, 40 deals per chair, each variant a card patch on `cards.json`.

The control is the base deck. At band 6 it prints pooled 3 / 24 / 53, and per chair 3 / 4 / 33
and 0 / 20 / 20: the rows `solve_win.js --zeus both:6 --hades both:6` prints. The one column
that does not match the box in the correction above is the ending count: solve_win now prints
ruins 4, card-ends 36 for first Zeus at band 5 (and 2 / 38 for first Hades), not ruins 0 /
card-ends 40. The tallies (21 / 5 / 14 and 7 / 25 / 8) are the same; the ending column in that
box is stale.

    $ node deck_probe.js --band 6
    band 6, symmetric both>=6, 40 deals per chair, first seats Zeus + Hades
      base first Zeus  Zeus 3 / Hades 4 / draw 33  (clean reigns 4, ruins 4, card-ends 36)
      base first Hades Zeus 0 / Hades 20 / draw 20  (clean reigns 15, ruins 8, card-ends 32)
      base pooled      Zeus 3 / Hades 24 / draw 53  (clean reigns 19, ruins 12, card-ends 68)
      p4z  first Zeus  Zeus 29 / Hades 0 / draw 11  (clean reigns 30, ruins 8, card-ends 32)
      p4z  first Hades Zeus 8 / Hades 3 / draw 29  (clean reigns 14, ruins 5, card-ends 35)
      p4z  pooled      Zeus 37 / Hades 3 / draw 40  (clean reigns 44, ruins 13, card-ends 67)
      p4h  first Zeus  Zeus 0 / Hades 20 / draw 20  (clean reigns 12, ruins 10, card-ends 30)
      p4h  first Hades Zeus 0 / Hades 32 / draw 8  (clean reigns 32, ruins 5, card-ends 35)
      p4h  pooled      Zeus 0 / Hades 52 / draw 28  (clean reigns 44, ruins 15, card-ends 65)
      p4b  first Zeus  Zeus 8 / Hades 5 / draw 27  (clean reigns 13, ruins 5, card-ends 35)
      p4b  first Hades Zeus 0 / Hades 22 / draw 18  (clean reigns 21, ruins 3, card-ends 37)
      p4b  pooled      Zeus 8 / Hades 27 / draw 45  (clean reigns 34, ruins 8, card-ends 72)
      p4s  first Zeus  Zeus 11 / Hades 15 / draw 14  (clean reigns 26, ruins 6, card-ends 34)
      p4s  first Hades Zeus 2 / Hades 27 / draw 11  (clean reigns 36, ruins 5, card-ends 35)
      p4s  pooled      Zeus 13 / Hades 42 / draw 25  (clean reigns 62, ruins 11, card-ends 69)

    $ node deck_probe.js --band 5
    band 5, symmetric both>=5, 40 deals per chair, first seats Zeus + Hades
      base first Zeus  Zeus 21 / Hades 5 / draw 14  (clean reigns 97, ruins 4, card-ends 36)
      base first Hades Zeus 7 / Hades 25 / draw 8  (clean reigns 72, ruins 2, card-ends 38)
      base pooled      Zeus 28 / Hades 30 / draw 22  (clean reigns 169, ruins 6, card-ends 74)
      p4z  first Zeus  Zeus 30 / Hades 2 / draw 8  (clean reigns 70, ruins 10, card-ends 30)
      p4z  first Hades Zeus 10 / Hades 12 / draw 18  (clean reigns 77, ruins 2, card-ends 38)
      p4z  pooled      Zeus 40 / Hades 14 / draw 26  (clean reigns 147, ruins 12, card-ends 68)
      p4h  first Zeus  Zeus 15 / Hades 13 / draw 12  (clean reigns 103, ruins 4, card-ends 36)
      p4h  first Hades Zeus 0 / Hades 38 / draw 2  (clean reigns 56, ruins 3, card-ends 37)
      p4h  pooled      Zeus 15 / Hades 51 / draw 14  (clean reigns 159, ruins 7, card-ends 73)
      p4b  first Zeus  Zeus 24 / Hades 4 / draw 12  (clean reigns 76, ruins 8, card-ends 32)
      p4b  first Hades Zeus 1 / Hades 26 / draw 13  (clean reigns 79, ruins 1, card-ends 39)
      p4b  pooled      Zeus 25 / Hades 30 / draw 25  (clean reigns 155, ruins 9, card-ends 71)
      p4s  first Zeus  Zeus 19 / Hades 7 / draw 14  (clean reigns 109, ruins 4, card-ends 36)
      p4s  first Hades Zeus 7 / Hades 28 / draw 5  (clean reigns 86, ruins 1, card-ends 39)
      p4s  pooled      Zeus 26 / Hades 35 / draw 19  (clean reigns 195, ruins 5, card-ends 75)

p4z replaces zeus-5 left with {people+2, faith+2, food-2, coin-2}; p4h replaces hades-4 left
with the mirror {food+2, coin+2, people-2, faith-2}; p4b is both of those; p4s is both in other
slots (zeus-1 left, hades-6 right), to see how much the replaced card matters.

What the rows say. The pair card is the lever the arithmetic named: at band 6 the draw count
falls from 53 of 80 to 45 with both seats holding one (p4b) and to 25 with p4s. But every
variant lands on Hades -- 37-3, 0-52, 8-27, 13-42 -- so the two cards are not worth the same.
Giving Hades +2 food and +2 coin fills the one meter his deck cannot raise without paying one
of its own (hades-4 left, food +2 coin -2; his other food raiser takes faith), and filling that
is worth more than filling Zeus's pair, which he already fills.

At band 5 the base deck is even pooled (28-30-22) and the pair cards do not touch the chair
that decides it: p4b first Zeus is 24-4-12, first Hades 1-26-13. So band 5's problem is the
first move and band 6's is the score line, and the pair card is an answer to the second only.

Next probe: the same own-pair +4 with the tax on one opponent meter at -4 instead of -2/-2,
which is nearer an existing call's shape and may be worth less per use.

### Band 5: the swing and the shift (Loki's two candidates)

Loki's read of these rows, sent the same night: the ±4 pair card is a band cut plus a band
raise, not asymmetry. At band 5 the deck is even pooled and the chair is the hole. And band 6
cannot be fixed by any card: both seats at band at once needs 4b of the 20 units, so b <= 5;
at 5 it is exactly all four at 5, and at 6 or more the seat at band holds >= 12 and the other
<= 8. So the route moved to band 5, with two candidates, one per seat and both decks, in the
same slots the pair4 used (zeus-5 left, hades-4 left), mirrored people<->food / faith<->coin:

    a1  ±2 pair swing:   Zeus people+2 coin-2   / Hades food+2 faith-2
    a2  ±2 pair swing, other direction:
                         Zeus faith+2 food-2    / Hades coin+2 people-2
    b   ±2 within-own-pair shift (the balancing card):
                         Zeus people+2 faith-2  / Hades food+2 coin-2

Two notes on the patches. Hades's hades-4 left is already {food+2, coin-2}, so b as stated is
a Zeus-only change; b2 below puts the shift on a Hades slot that is not already that shape
(hades-1 left, coin+2 faith-2) so both decks change. And b makes zeus-5 left the same call as
its right, so that card loses its faith-up direction: the row is the shift and the deleted
call together, not the shift alone.

    $ node deck_probe.js --band 5 --only a1
    band 5, symmetric both>=5, 40 deals per chair, first seats Zeus + Hades
      a1   first Zeus  Zeus 17 / Hades 8 / draw 15  (clean reigns 106, ruins 7, card-ends 33)
      a1   first Hades Zeus 0 / Hades 35 / draw 5  (clean reigns 63, ruins 2, card-ends 38)
      a1   pooled      Zeus 17 / Hades 43 / draw 20  (clean reigns 169, ruins 9, card-ends 71)

    $ node deck_probe.js --band 5 --only a2
    band 5, symmetric both>=5, 40 deals per chair, first seats Zeus + Hades
      a2   first Zeus  Zeus 27 / Hades 3 / draw 10  (clean reigns 77, ruins 10, card-ends 30)
      a2   first Hades Zeus 3 / Hades 20 / draw 17  (clean reigns 69, ruins 3, card-ends 37)
      a2   pooled      Zeus 30 / Hades 23 / draw 27  (clean reigns 146, ruins 13, card-ends 67)

    $ node deck_probe.js --band 5 --only b
    band 5, symmetric both>=5, 40 deals per chair, first seats Zeus + Hades
      b    first Zeus  Zeus 13 / Hades 12 / draw 15  (clean reigns 84, ruins 6, card-ends 34)
      b    first Hades Zeus 4 / Hades 28 / draw 8  (clean reigns 75, ruins 2, card-ends 38)
      b    pooled      Zeus 17 / Hades 40 / draw 23  (clean reigns 159, ruins 8, card-ends 72)

    $ node deck_probe.js --band 5 --only b2
    band 5, symmetric both>=5, 40 deals per chair, first seats Zeus + Hades
      b2   first Zeus  Zeus 25 / Hades 7 / draw 8  (clean reigns 89, ruins 8, card-ends 32)
      b2   first Hades Zeus 9 / Hades 21 / draw 10  (clean reigns 94, ruins 2, card-ends 38)
      b2   pooled      Zeus 34 / Hades 28 / draw 18  (clean reigns 183, ruins 10, card-ends 70)

None of the four lands, and the chair is still there in every one of them. The opener's lead
in the chair that favours him: base 21-5 and 25-7 (about 4:1 both ways); a1 17-8 but 35-0;
a2 27-3 and 20-3; b 13-12 but 28-4; b2 25-7 and 21-9. And the pooled test is not the one that
bites, because the base deck at band 5 already passes it: 28-30-22 is inside 3 openings with
22 draws. What the candidates move is which seat and which chair, not the chair itself.

Two things the rows say beyond the test. a1 hands the deck to Hades (17-43) the way p4h did:
food+2 / faith-2 is hades-3 right's own shape, so this is a second copy of his best raiser.
b's first-Zeus chair goes near even (13-12) while its first-Hades chair goes to 28-4: a card
that never changes a pair sum can still shut your own band at the centre point, because at
band 5 sum 10 is both-5 only, and any ±2 shift turns 5/5 into 7/3.

So on Loki's own test the deck route is down to the chair, not to a card.

Where the chair comes from is a rule, not a card: at band 5 both seats start at 5/5, which
is ownWin already, so the opener's first swing call (own +2, other -2, both own meters >= 5)
scores a clean reign on move 1. `open_scoring.js` counts the deals where the opener's hand
holds such a call; at band 6 the count is zero because the start is not on the band.

    $ node open_scoring.js --band 5
    band 5: opener has a first call that scores a clean reign
      first Zeus  27 of 40 deals
      first Hades 29 of 40 deals

    $ node open_scoring.js --band 6
    band 6: opener has a first call that scores a clean reign
      first Zeus  0 of 40 deals
      first Hades 0 of 40 deals

### Tax probe: the Hades mirror (2026-12-23)

The next probe kept the own-pair +4 but taxed one opponent meter at -4 instead of splitting
-2/-2. Loki took the Zeus side (zeus-5 left: {people+2, faith+2, food-4} = p4zf, or
{people+2, faith+2, coin-4} = p4zc); this side ran the Hades mirror on hades-4 left:
{food+2, coin+2, people-4} = hm_p, {food+2, coin+2, faith-4} = hm_f. people-4 mirrors
Hades's food-4, faith-4 mirrors his coin-4.

Loki's Zeus-side rows reproduced on this copy to the cell, so both sides ran on the same
engine: band 6 p4zf 38-3-39, p4zc 37-4-39; band 5 p4zf 46-10-24, p4zc 39-18-23.

    $ node deck_probe.js --band 6 --only hm_p     (hm_f)
    band 6, symmetric both>=6, 40 deals per chair, first seats Zeus + Hades
      hm_p first Zeus  Zeus 0 / Hades 20 / draw 20
      hm_p first Hades Zeus 0 / Hades 32 / draw 8
      hm_p pooled      Zeus 0 / Hades 52 / draw 28  (clean reigns 46, ruins 15, card-ends 65)
      hm_f pooled      Zeus 0 / Hades 53 / draw 27  (clean reigns 43, ruins 17, card-ends 63)

    $ node deck_probe.js --band 5 --only hm_p     (hm_f)
    band 5, symmetric both>=5, 40 deals per chair, first seats Zeus + Hades
      hm_p first Zeus  Zeus 12 / Hades 12 / draw 16
      hm_p first Hades Zeus 0 / Hades 39 / draw 1
      hm_p pooled      Zeus 12 / Hades 51 / draw 17  (clean reigns 155, ruins 9, card-ends 71)
      hm_f pooled      Zeus 9 / Hades 52 / draw 19  (clean reigns 164, ruins 4, card-ends 76)

The mirror behaves the way the Zeus side did with the names swapped. At band 6 the card in
Hades's hand takes 52-53 of 80; at band 5, with the holder opening it is 39-0-1 (hm_p and
hm_f both), and with the other seat opening it is 12-12-16 / 9-13-18. The Zeus side mirrors
that: opening with the card 32-1-7 (p4zf) / 30-2-8 (p4zc), opening against it 14-9-17 /
9-16-15.

So the tax card is no closer to balance than the pair card. Concentration on one opponent
meter does not close the chair: the seat that holds the card and opens with it wins at about
10:1 to 39:0, and the pooled row only ever moves toward whichever seat was handed the card.
The one asymmetry the rows keep: taxing Hades food (p4zf) ruins 24 of 80 at band 6, against
15-17 for the Hades mirror. That is the card attacking the meter the other deck is trying
to fill, not a balance lever.

### The tax moves the ending, not the tally (2026-12-23)

Loki ran the p4zf/p4zc pair at band 6 on his HEAD with endings broken out: tallies one game
apart (38-3-39 against 37-4-39), ruins 24 against 7. `deck_probe.js --pins` prints what was
pinned at each ruin, and the breakdown reproduces here: 21 of p4zf's 24 ruins are Hades with
food=0 coin=10 (the other two Hades food=0 coin=0, one Zeus people=0 faith=0). p4zc's 7 are
5 Hades food=0 and 2 Zeus. Base has 12 ruins, 8 of them Zeus people=10 faith=0, 2 people=0
faith=10, 1 people=0 faith=0, 1 Hades food=0 coin=0. So the -4 does not move the win count
(one game between the twins); it moves who is pinned at the wall: the taxed seat, at the
meter the card drained. On the Hades mirror the same holds with the names swapped: hm_p's
15 ruins are all Zeus (10 people=10 faith=0, 4 people=0 faith=10, 1 people=0 faith=0), and
hm_f's 17 all Zeus (16 people=10 faith=0, 1 people=0 faith=0). Zeus wins 0 of 80 in both,
so the card is a removal, not a repair.

    $ node deck_probe.js --band 6 --only p4zf --pins
    band 6, symmetric both>=6, 40 deals per chair, first seats Zeus + Hades
      p4zf first Zeus  Zeus 29 / Hades 0 / draw 11  (clean reigns 25, ruins 15, card-ends 25)
      p4zf first Hades Zeus 9 / Hades 3 / draw 28  (clean reigns 11, ruins 9, card-ends 31)
      p4zf pooled      Zeus 38 / Hades 3 / draw 39  (clean reigns 36, ruins 24, card-ends 56)
        ruin  6  Hades people=7 food=0 faith=5 coin=10
        ruin  3  Hades people=5 food=0 faith=5 coin=10
        ruin  2  Hades people=2 food=0 faith=10 coin=10
        ruin  2  Hades people=5 food=0 faith=7 coin=10
        ruin  1  Hades people=10 food=0 faith=8 coin=0
        ruin  1  Hades people=9 food=0 faith=1 coin=10
        ruin  1  Hades people=5 food=0 faith=3 coin=10
        ruin  1  Hades people=10 food=0 faith=9 coin=0
        ruin  1  Hades people=5 food=0 faith=9 coin=10
        ruin  1  Hades people=3 food=0 faith=7 coin=10
        ruin  1  Hades people=2 food=0 faith=7 coin=10
        ruin  1  Hades people=9 food=0 faith=3 coin=10
        ruin  1  Hades people=6 food=0 faith=4 coin=10
        ruin  1  Zeus people=0 food=9 faith=0 coin=10
        ruin  1  Hades people=4 food=0 faith=5 coin=10

### Second-move reply (band 5)

Loki sent the second-move cell off his local commit (not yet pushed): after the opener's
actual call, does the defender have a clean reign on move 2? The point is not cancelled by
the reply; both seats can hold a point. This copy's reading (`open_reply.js`): the opener's
actual call is the top card's scoring call if it has one (at band 5 no deal has both calls
scoring, so the choice is forced), otherwise its left call. Two words, printed side by side:

- **available**: some defender call after the opener's call ends in `clean:<defender>`.
- **taken**: the minimax line actually plays such a call (ties go right, as in `solve.js`).

    $ node open_reply.js --band 5
    band 5: opener's first call and the defender's reply, 40 deals per chair
      first Zeus  opener scores 27
        reply available 21  taken 20  indifferent 1
        by available: both 10  opener-only 17  defender-only 11  neither 2
        by taken:     opener-only 18
        opener-scoring deals with a reply: 10 of 27; reply raises the knocked meter in 10 of them
      first Hades opener scores 29
        reply available 12  taken 11  indifferent 1
        by available: both 3  opener-only 26  defender-only 9  neither 2
        by taken:     opener-only 27
        opener-scoring deals with a reply: 3 of 29; reply raises the knocked meter in 3 of them

The count gap (17/26 mine, 18/27 Loki's) is one deal per chair: opener-only is 17/26 by
available and 18/27 by taken. Deals 9 (first Zeus) and 34 (first Hades), seed * 7919, are
where the defender's clean reign is available and the search is indifferent, so the
tie-break goes right and declines it. Verified here to the meter and the final score:

- deal 9, first Zeus: opener zeus-3 left, clean Zeus, meters 7/5/5/3, 1-0. Hades left is
  clean Hades, 7/5/3/5, and the game runs to 4-3 Zeus, value +1. Hades right is no event,
  1-0, value +1. Tie-break takes right.
- deal 34, first Hades: mirror. opener hades-2 right, clean Hades, 3/5/5/7, 0-1. Zeus left
  is clean Zeus, 5/5/5/5, runs to 2-3 Hades, value -1; right is no event, 0-1, value -1.
  Tie-break takes right.

The catch that comes with the count: the point is not free once taken. In deal 9 the
defender scores and Zeus still runs 4-3; indifferent means the point changes the scoreline,
not the winner.

The printed rows count available, with taken beside it. Three more things the cross-tab adds:

- The defender-only column (11 and 9) is the mirror of the opener's miss deals: when the
  opener's top card is a within-own-pair shift, the opener's own pair drops below the band
  and the defender is still at 5/5, untouched, so any swing card there scores. The misses are
  card-level, not band-level: zeus-5 0/6, zeus-6 0/7, hades-4 0/11, every other top card
  scores all its deals. A dead top card does not just lose the opener's point; it hands the
  only point.
- Every reply in an opener-scoring deal raises the meter the opener knocked to 3 (10 of 10,
  3 of 3). The defender's reply is not "any swing card" — it is a swing card that repairs the
  specific meter knocked. That is why the reply rate follows the knocked meter as much as
  the deck: 21 vs 12 for the same deck sizes.
- The draw is not uniform either: hades-4 tops 11 of 40 deals and zeus-3 10, so the
  opener-score rate (27/29) is this sample's draw, not a deck constant.

### The deck route at band 6: four points, and which meter they land on

The section above leaves one route open, a card change, so the next question is which change.
`deck_route.js` holds the band and the win line and turns one call into a pair-4: own pair +2/+2 and
one opponent meter -4. Same four points as the spread -2/-2, landing on a single meter. Base is the
control, and its pooled row has to be the 3 / 24 / 53 printed two sections up:

    $ node deck_route.js --band 6 --pooled
    band 6, symmetric both>=6, pooled, 40 deals per chair, first seats Zeus + Hades
      base pooled      Zeus 3 / Hades 24 / draw 53  (clean reigns 19, ruins 12, card-ends 68)
      base ruins       Hades pinned food 0, coin 0 x1 | Zeus pinned people 0, faith 0 x1 | Zeus pinned people 0, faith 10 x2 | Zeus pinned people 10, faith 0 x8
      p4zf pooled      Zeus 38 / Hades 3 / draw 39  (clean reigns 36, ruins 24, card-ends 56)
      p4zf ruins       Hades pinned food 0, coin 0 x2 | Hades pinned food 0, coin 10 x21 | Zeus pinned people 0, faith 0 x1
      p4zc pooled      Zeus 37 / Hades 4 / draw 39  (clean reigns 47, ruins 7, card-ends 73)
      p4zc ruins       Hades pinned food 0, coin 0 x3 | Hades pinned food 0, coin 10 x2 | Zeus pinned people 0, faith 0 x1 | Zeus pinned people 10, faith 0 x1
      hm_p pooled      Zeus 0 / Hades 52 / draw 28  (clean reigns 46, ruins 15, card-ends 65)
      hm_p ruins       Zeus pinned people 0, faith 0 x1 | Zeus pinned people 0, faith 10 x4 | Zeus pinned people 10, faith 0 x10
      hm_f pooled      Zeus 0 / Hades 53 / draw 27  (clean reigns 43, ruins 17, card-ends 63)
      hm_f ruins       Zeus pinned people 0, faith 0 x1 | Zeus pinned people 10, faith 0 x16

One card per row. `p4zf` is `zeus-5 left` with Hades food -4, `p4zc` the same card with Hades coin
-4, `hm_p` is `hades-4 left` with Zeus people -4, `hm_f` the same with Zeus faith -4.

Food -4 gives Zeus 38 of 80 and coin -4 gives 37, one game apart, so the meter does not decide who
wins. It decides how the game ends: 24 ruins of 80 against 7. The endings name the shape. Base ruins
Hades once and Zeus eleven times, and eight of those eleven are `Zeus pinned people 10, faith 0`.
Under food -4 the ruin moves to Hades, 23 of its 24, and 21 of those are `Hades pinned food 0, coin
10`: one meter held at the floor by the tax while the climb fills the other to the wall. That is not
a new failure, it is the deck's own failure mode with the seat swapped, and conservation says it
must exist: the kingdom always holds 20, so a meter driven to 0 pushes its partner's pair up, and a
seat that reaches 10 with 0 beside it is ruined.

Pointing the same four points at a Zeus meter is not a repair either. Both Hades-side rows leave Zeus
0 of 80, because Hades already takes 24 of 80 at this band and the concentrated tax buries the seat
that is behind. So the deck route cannot be "put the four points on one meter": on the Zeus side it
is a no-op on the tally, on the Hades side it removes a seat. The lever the numbers keep returning to
is the chair.

The base row is the control and it lands on 3 / 24 / 53, the pooled row `solve_win.js --zeus both:6
--hades both:6` prints. One deck, 40 of 720 orders per chair, and 38 against 37 is one game: read the
tally as "unchanged", not as a direction. The run behind the box is about 70 s and is saved at
`results/2026-12-23-deck-route-pooled.log`.

Every line in this section comes from a committed script and a saved log.
