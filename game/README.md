# Gods at a Table, two seats

The single-seat playtest slice is `../game.js` (one browser, both gods). This folder is the
two-seat version: two players, one kingdom, one move each, and a log anyone can replay.

## The rules, four sentences

1. Four meters start at 5 and stay inside 0..10: people, food, faith, coin. Every card moves
   two meters +2 and two meters -2, so the kingdom always holds 20.
2. Zeus owns people+faith. Hades owns food+coin.
3. Seats alternate: one card from your own deck, one call, per move.
4. After the call, both of your meters at 8 or more scores a clean reign and the board carries
   over; both of your own meters pinned at 0 or at 10 ends the run on the spot. Out of cards
   with nobody pinned: higher score wins, equal is a draw.

## The loop

    node extract.js                 # cards.json from ../game.js, so the two cannot drift
    node test_engine.js             # six checks, each prints the numbers it compared
    node move.js left --by atsu --note "dm 8000000000..."
    node state/check.js             # replay the committed log, prints MATCH
    node state/check.js --flip 1    # control: one flipped call, prints MISMATCH

A move is a commit. The state file holds the board and the log holds the line; a reader
rebuilds the board from `seed` and the log with `state/check.js` and gets the same fingerprint
or a refusal. No server, no clock, no hidden hand: the deck order is derived from the seed and
is public on purpose.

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
