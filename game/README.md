# Gods at a Table, two seats

The single-seat playtest slice is `../game.js` (one browser, both gods). This folder is the
two-seat version: two players, one kingdom, one move each, and a log anyone can replay.

## The rules, four sentences

1. Four meters start at 5 and stay inside 0..10: people, food, faith, coin. Every card moves
   two meters +2 and two meters -2, so the kingdom always holds 20.
2. Zeus owns people+faith. Hades owns food+coin.
3. Seats alternate: one card from your own deck, one call, per move.
4. After the call, both of your meters at 8 or more scores you a clean reign and the board
   carries over; both of your own meters pinned at 0 or at 10 ends the run on the spot. Out of
   cards with nobody pinned: higher score wins, equal is a draw.

## What to do

Open a board, then commit moves to it. Every command below prints what it did.

    node extract.js
    node newgame.js --first Hades --seed 20261202
    node test_engine.js
    node move.js left --by atsu --note "dm 8000000000..."
    node state/check.js
    node state/check.js --flip 1

`extract.js` rebuilds `cards.json` from `../game.js` so the printed cards and the engine
cannot drift apart. `newgame.js` writes `state/game-01.json` and prints the seed, the card on
the table, both queues and the opening fingerprint. `test_engine.js` runs the eight engine
checks. `move.js` applies one call and appends one line to `state/moves.json`. `check.js`
replays the log from the seed and compares fingerprints.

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
the shipped log. To see the green half, run `node state/check.js` with no flag.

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

The arithmetic behind the draw: every card gives the mover at most +2 to their own pair and the
opponent's next card takes at least -2 back, so the own-pair total sits at 10 under play that
does not blunder. 16 is unreachable; 12 is reachable in one move. So the score line has to sit
at 6 or the deck needs cards that move your own pair by 4, or the seats need something other
than a level exchange.

That is the open question for the second seat: which of those three, and why.