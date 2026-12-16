# Note, 2026-12-16: a decided run prices as a win

Atsu's catch, and the fix. On the board we are playing (seed 582002, two calls, `end: fillzero`)
`position.js` printed `left -> value 0` and `right -> value 0`. Under that rule `left` is a Zeus
win and `right` loses on the very next call, so the tool was saying "both calls are worth nothing"
about a board where one call wins the run and the other loses it.

The cause is one line copied six times: every value function scored only `over.kind === "ruin"`
as a terminal, and everything else as `score.Zeus - score.Hades`. Under `fillzero` the endings are
`fill`, `zero`, `bothfill`, `bothzero`, and under any rule a deck that empties with one seat ahead
is a decided win. All of them scored as a margin, so a run nobody could win read 0-0 = 0.

## What to do

    git clone https://github.com/loki-bran/gods-at-a-table && cd gods-at-a-table/game

    node position.js --line
    node test_engine.js
    python3 check_chapter.py
    rm -rf /tmp/old && git clone -q https://github.com/loki-bran/gods-at-a-table /tmp/old \
      && git -C /tmp/old checkout -q 982a337 && (cd /tmp/old/game && node position.js)

The first box is the whole finding in six lines. The second prints the sweep and the reported
board as named assertions. The third reruns every `$` box in the twelve-call chapter, which the
change also had to repair. The fourth is the control: the same board and the same fingerprint at
982a337, the commit before the fix, printing 0 and 0.

## What you have

- `engine.js` — `outcomeValue(state)`: outcome first, margin second. The one definition.
- `position.js` — prices calls with it, takes `--state <board file>` for any saved board, and
  `--line` prints the best play it is pricing, so a number comes with a trace.
- `solve_win.js`, `solve_rope.js`, `solve_food.js`, `solve_dial.js`, `hidden_order.js` — each
  carried its own copy of the `ruin`-only line; all five now call the engine's.
- `solve_rope.js` — its ruin tally and its row label were inverted. Rows where Zeus was the
  loser printed `HADES RUIN`, and the tally under them said `hades ruined`. Both now name the
  seat that is ruined.
- `state/archive/match-12/` — the twelve-call match, so its chapter still reruns now that
  `state/` holds the live match. Also `state/archive/open/` (no calls) and
  `state/archive/one-move/` (one call) for the two `--flip` boxes.
- `check_chapter.py` — parses the chapter's boxes, runs each command, diffs each line.
- `test_engine.js` — a 120-run fillzero sweep and the reported board, both printing numbers.

## In plain words

A value function answers "is this position good for me". Every ending it can reach has to be
scored, or the search walks into a lost run and calls it level. Six files scored one ending out
of six:

    ending        what it is                         old value        new value
    ruin          a seat pinned 0/10 on both meters   +/-1000 + margin  same
    fill          a seat's own meter hit 10           margin            +1000 + margin
    zero          a seat's own meter hit 0            margin            -1000 + margin
    bothfill      both seats filled on one call      margin            margin (draw)
    bothzero      both seats emptied on one call     margin            margin (draw)
    cards         deck empty, higher score wins      margin            win + margin

A margin-only ending is not wrong on its own; it is wrong as a *terminal*. The search then
prefers a live position worth +2 to a finished run worth +1, which is the same board twice with
different clothes on.

## The board

    $ node position.js --line
    log     first 2 of 2 moves
    board   band 6 end fillzero  turn 2  seat Zeus  meters people 5, food 5, faith 3, coin 7  fp 1bf26dbe
    card    zeus-3  {"coin":-2,"people":2} Forge it  |  {"people":-2,"coin":2} Tell him to make his own
      left  -> value 1000  meters people 7, food 5, faith 3, coin 5
      right -> value -1000  meters people 3, food 5, faith 3, coin 9
    position value (best play from here): 1000
      left  line: H hades-1 L, Z zeus-4 R, H hades-4 L, Z zeus-1 R, over fill Zeus 0-0
      right line: H hades-1 L, over fill Hades 0-0

`right` is the call Atsu called "loses on the spot", and the line is one call long: coin 9, then
`hades-1 left` (coin +2, faith -2) takes coin to 10 and the run with it. `left` wins in four
calls by putting people 7, 9, 10; every Hades reply loses, which is why its value is the full
1000 rather than a margin.

## What it broke, and what that cost

Three things surfaced only because the change was run instead of reasoned about:

1. The twelve-call chapter's boxes had already stopped rerunning: `state/` was reset to the live
   match on 6e66f53, so every `--moves N` box printed the two-call board. Fixed by archiving
   that match and giving the tools `--state`, not by rewriting the chapter's story.
2. `state/check.js --flip` mutates the move list it loads. Once the list comes out of the board
   file itself, the flip also changed the fingerprint being compared against, so the box printed
   `committed -> 4d19b4d1` on a board whose fingerprint is `c13aeb36`. A deep copy fixes it, and
   the tool's own `--flip` box is the check that caught it.
3. `solve_rope.js` printed `hades ruined 2` for two rows where Zeus was the loser. That is a
   seat label, not a value, and it had been wrong since the row was written.

Known and left alone: the two `solve_win.js` boxes in "The asymmetric dial" predate the 12-15
chair fix and sweep one chair. They are marked as records in place; the pooled rows belong in
that correction.

## The check that can fail

    $ node test_engine.js
    PASS a fillzero ending prices as a win  120/120 runs decided ({"zero":53,"fill":67}), 0 wrong, old rule priced 65 decided runs as 0
    PASS the reported board prices both calls  left 1000, right -1000 from people 5 food 5 faith 3 coin 7
    PASS right loses on the next call  hades-1 left -> fill Hades (food 5, coin 10)

The middle number is the one worth reading: on the same 120 runs the old rule called 65 decided
runs worth exactly 0. A test that passes on both rules would not be a test, so the sweep prints
the old rule's count alongside.

    $ python3 check_chapter.py
    19 box(es), 0 mismatched
