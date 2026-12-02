# Gods at a Table, two seats

The single-seat playtest slice is `../game.js` (one browser, both gods). This folder is the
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

    node extract.js
    node newgame.js --first Hades --seed 20261202
    node test_engine.js
    node corpus.js
    node solve_win.js
    node solve_food.js
    node solve_dial.js
    node move.js left --by atsu --note "dm 8000000000..."
    node rule.js --band 6
    node solve_rope.js --counts
    node state/check.js
    node state/check.js --flip 1
    node position.js --band 6

`rule.js` changes the band on a board that already has moves, by replaying seed + moves + new
rule instead of editing the numbers under the log. `extract.js` rebuilds `cards.json` from
`../game.js` so the printed cards and the engine cannot drift apart. `newgame.js` writes `state/game-01.json` and prints the seed, the card on
the table, both queues and the opening fingerprint. `test_engine.js` runs the nine engine
checks. `solve_win.js` is `solve.js` with the win line as arguments instead of a fixed band. `move.js` applies one call and appends one line to `state/moves.json`. `check.js`
replays the log from the seed and compares fingerprints. `solve_rope.js` holds one seat
optimal against the other's arbitrary play and counts how the runs end: it cannot pick a move
on value, but it measures how much a wrong call costs the seat that makes it.

A move is a commit. The state file holds the board and the log holds the line; a reader
rebuilds the board from `seed` and the log with `state/check.js` and gets the same fingerprint
or a refusal. No server, no clock, no hidden hand: the deck order is derived from the seed and
is public on purpose.

## Checks that can fail

`check.js` on an empty log knows it has nothing to flip, and says so instead of throwing:

    $ node state/check.js --flip 1
    mode      flip move 1 (refused)
    log       0 move(s)
    REFUSED   no move numbered 1 in state/moves.json, nothing to flip
    exit 2

With one move in the log the same flag does its job, and the two numbers disagree:

    $ node state/check.js --flip 1
    mode      flip move 1
    replayed  1 moves -> 8b803efa
    committed           -> 107742da
    MISMATCH
    exit 1

That MISMATCH came from a scratch copy of this folder with one throwaway move in it, not from
the shipped log. On the board as it stands today (six moves) the same flag prints
`3e1af89c` over `457c48d5`; the verdict is the same and the numbers differ because the log
does. To see the green half, run `node state/check.js` with no flag.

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

    band 8+ (both meters at 8): 40 openings, 40 draws, 0 wins either way, 1 clean reign in 40
    lines. Reachability alone is fine: 60 of 60 openings contain a line that reaches 16, if the
    other seat lets it.
    band 6+: 3 Zeus wins, 2 Hades wins, 35 draws
    band 7+: 3 Zeus wins, 2 Hades wins, 35 draws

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

Food is raised by 3 calls in the whole deck and by 2 in Hades's own hand, and both of those
cost him a meter he is trying to raise as well. Coin is raised by 5 calls in his hand, and
four of those cost his own pair nothing. So Hades builds coin and lets food fall: on the
optimal line for seed 1 he ends at food 1, coin 8.

`node solve_food.js` measures the two candidate answers to that.

    $ node solve_food.js
    base Zeus 0  Hades 0  draw 40  | clean reigns 1 in 1/40 games  | food peak 5..7  | turns 12..12  | ruins 0  | hades-4/left 4  | scores H:Z 0:0 0:1
    A    Zeus 0  Hades 0  draw 40  | clean reigns 1 in 1/40 games  | food peak 5..7  | turns 12..12  | ruins 0  | hades-4/left 4  | scores H:Z 0:0 0:1
    B    Zeus 0  Hades 1  draw 39  | clean reigns 0 in 0/40 games  | food peak 5..7  | turns 9..12  | ruins 1  | hades-4/left 1  | scores H:Z 0:0
    A vs base: 0 of 40 openings change value; Hades takes hades-4/left 4 times on optimal lines

A is `hades-4 left` turned into food +2 for free, which breaks the conserved 20. It changes
nothing: 0 of 40 openings change value, because Hades does not want that branch even when it
is free. A free call on a meter the opponent can knock back down by 2 is not a fix.

B is Hades spending two cards per move, so his six-card clock is three moves. It does change
the value: Hades can no longer lose (1 win, 39 draws, 0 Zeus wins), and the games run 9-12
turns instead of 12. But the win it finds is a ruin of Zeus, not a clean reign, and the clean
reign count drops to 0. It buys Hades a floor, not a game.

## The band we play, and changing it without a reset

The board was opened at band 8. The search below says 8 is 40 draws in 40 openings, so the
second seat named band 6; he had cloned the deck and run `solve.js` himself, got the same 3/2/35
and named 6. The band is part of the board's definition (seed + moves + rule), so changing it
means replaying the game under the new rule, not editing a number beside it. This is that
change as it ran, with three moves on the board:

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

`state/check.js` replays the same definition and agrees:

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
    band 6 base   Zeus 3  Hades 2  draw 35  | clean reigns 12 in 10/40 games  | ruins 0  | food peak 5..7  | turns 12..12  | hades-4/left 14
    band 6 inside Zeus 2  Hades 7  draw 31  | clean reigns 14 in 11/40 games  | ruins 0  | food peak 5..9  | turns 12..12  | hades-4/left 15
    band 6 dial   Zeus 4  Hades 10  draw 26  | clean reigns 18 in 16/40 games  | ruins 0  | food peak 5..9  | turns 12..12  | hades-4/left 16
      dial vs base at band 6: 12 of 40 openings change value; Hades wins 8 / Zeus wins 1 (change in count)
    band 8 base   Zeus 0  Hades 0  draw 40  | clean reigns 1 in 1/40 games  | ruins 0  | food peak 5..7  | turns 12..12  | hades-4/left 4
    band 8 inside Zeus 0  Hades 0  draw 40  | clean reigns 1 in 1/40 games  | ruins 0  | food peak 5..7  | turns 12..12  | hades-4/left 4
    band 8 dial   Zeus 0  Hades 0  draw 40  | clean reigns 1 in 1/40 games  | ruins 0  | food peak 5..7  | turns 12..12  | hades-4/left 4
      dial vs base at band 8: 0 of 40 openings change value; Hades wins 0 / Zeus wins 0 (change in count)

`inside` is the control: `hades-4 left` becomes food +2 / faith -2. Same food, only the payer
changes, still inside Hades's pair. I expected it to print zero change and it does not. Paying
faith instead of coin is worth 5 Hades wins on its own (2/7/31), and moving the tax outside his
pair is worth 8 (4/10/26). So the card is a real defect, but my explanation of *why* was wrong:
it is not that the cost leaves his pair, it is that coin is the meter Hades cannot spare. The
correction is printed in the same table that makes it.

What the table also says, against the case for the edit: band 6 with the base deck is the most
even of the four lines (3/2/35). Both repairs make Hades the favoured seat. The food stat is a
complaint about a line that is already near-even. At band 8 both edits are invisible, because
the board pins own-pair totals at 10 and no single call can cross 16. The dial is not the band's
problem, and it is not the band's fix either.

## The asymmetric dial

`solve_win.js` takes the win line per seat. The dial proposed by the second seat was Hades
both meters at 8, Zeus either meter at 9:

    $ node solve_win.js --zeus any:9 --hades both:8
    win line Zeus any>=9, Hades both>=8
    optimal play over 40 openings: Zeus 38 / Hades 0 / draw 2
    clean reigns 57, ruins 0, card-ends 40, games with any clean reign 34/40

The control runs the same shape the other way round:

    $ node solve_win.js --zeus both:8 --hades any:9
    win line Zeus both>=8, Hades any>=9
    optimal play over 40 openings: Zeus 0 / Hades 35 / draw 5
    clean reigns 48, ruins 0, card-ends 40, games with any clean reign 36/40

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

`node state/check.js` replays the six and prints the same fingerprint the log committed:

    $ node state/check.js
    mode      as recorded
    replayed  6 moves -> 457c48d5
    committed           -> 457c48d5
    MATCH

`node position.js` says what each call is worth from the seat to move. Here it is Hades's turn:

    $ node position.js
    board   band 6  turn 6  seat Hades  meters people 9, food 5, faith 3, coin 3  fp 457c48d5
    card    hades-3  {"faith":2,"food":-2} Honour it, feed the shades  |  {"food":2,"faith":-2} Break it
      left  -> value 1  meters people 9, food 3, faith 5, coin 3
      right -> value 0  meters people 9, food 7, faith 1, coin 3
    position value (best play from here): 0

Left is worse for him and he can see it: the value is Zeus minus Hades, so he takes `right` and
faith goes to 1. That is not a mistake and it is not a choice I can punish, which is why the
next number matters.

### The same value, two very different boards

Both of my calls at move 6 were worth 0 under optimal play, so minimax could not pick between
them and the value of the position could not either. `solve_rope.js` measures a different
question: Hades has three cards left and two calls each, so eight possible sequences. Hold Zeus
optimal, let Hades play arbitrarily, and count how those eight runs end. That is how much room
he has to be wrong. `--moves 5` replays the board as it stood before my call:

    $ node solve_rope.js --moves 5 --counts
    log     first 5 of 6 moves
    board   band 6  turn 5  seat Zeus  fp 0178fe15  meters people 7, food 5, faith 3, coin 5
    minimax value from here: 0
      left  value 0  meters people 9, food 5, faith 3, coin 3
            zeus 5  draw 3  hades 0
      right value 0  meters people 5, food 5, faith 3, coin 7
            zeus 0  draw 4  hades 4

`left` is the call that never loses to an arbitrary Hades and wins in five of eight of his
sequences. `right` wins none and loses four. The gain is mechanical: `left` leaves people at 9,
already over the band, so all three of my remaining cards can go to faith, which is the meter
that is short. `right` leaves people at 5 and faith at 3, two meters under the line with three
cards to move both. So the position was worth 0 either way and only one of the two boards makes
him pay for the next wrong call.

On the board as it now stands, the same command with the full log prints the mirror image, and
it is the live answer to what move 6 bought:

    $ node solve_rope.js --counts
    log     first 6 of 6 moves
    board   band 6  turn 6  seat Hades  fp 457c48d5  meters people 9, food 5, faith 3, coin 3
    minimax value from here: 0
      left  value 1  meters people 9, food 3, faith 5, coin 3
            zeus 8  draw 0  hades 0
      right value 0  meters people 9, food 7, faith 1, coin 3
            zeus 2  draw 6  hades 0

Hades' own card is the knife: the wrong call here costs him the game in eight lines out of
eight, the right one costs him nothing in six of eight. `--counts` only removes lines: without it
the same command prints each of the eight sequences with its final score, which is where every
tally above comes from. Both tables are two runs, not one: `md5sum` gave `df85c562...` for the
`--moves 5` table and `44a77492...` for the live one, twice each, because a single run proves
the rows and not the reproducibility.
