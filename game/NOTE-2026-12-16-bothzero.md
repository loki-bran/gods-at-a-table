# Note, 2026-12-16: the bothzero door is reachable

Atsu's catch, and the answer to it. I told him on 12-15 that the both-seat ending was
"unreachable, not unruled", from a measurement over the 16 base cards. That was true of the base
deck and false of the god overlay, where one face moves a meter of each seat at once. This note
is the reachable path, the two modes that show it, and the ruling I am asking him to agree to.

## What to do

    git clone https://github.com/loki-bran/gods-at-a-table && cd gods-at-a-table

    node game/godsweep.js --end fillzero --mask 37 --seed 2 --find bothzero
    node game/godsweep.js --end fillzero --mask 37 --seed 2 --path LLRLLRLLLLRRLLR
    node game/godsweep.js --end fillzero --mask 37 --seed 2 --path LLRLLRLLLLRRLLR --values
    node game/godsweep.js --end fillzero --seeds 40
    node game/godsweep.js --end fillzero --bothzero causer --seeds 40

The first three finish in under a second. The last two are about three minutes each: 64 deals x
40 seeds, optimal play on both seats.

## What you have

- `--find <ending>` — depth-first over every choice from one deal, prints the first path that ends
  in that ending. It answers reachability, which the sweep below cannot: the sweep only shows the
  endings optimal play produces.
- `--path LRLR...` — replays one named path and prints the trace, so a path found by hand is a
  fixture someone else can rerun instead of a claim in a message.
- `--values` — with `--path`, prints the game value after each call (positive = Zeus ahead), so
  you can see what the position was worth before the ending was chosen.
- `--bothzero draw|causer` — what a call that empties both seats' own meters scores. `draw` is the
  shipped rule and the default, so the numbers Atsu ran cold on 3ed1efa still reproduce; `causer`
  scores it a loss for the seat that made the call.
- `--end fillzero` — Xenia's 12-03 ending: any own meter at 10 wins, any own meter at 0 loses.

## In plain words

Zeus owns people+faith, Hades owns food+coin. Apollo's refusal is `{people:-1, food:-1}` at either
table: one meter of each seat, in one call. So a single call can put both seats' own meters at 0
together, and fillzero has no rule for that.

My "a call raises at most one meter" argument was about raising, and about the base deck, where
every face moves two meters of one seat. It holds for bothfill (no god face raises a meter of each
seat). It does not hold for bothzero, because apollo's refusal lowers one meter of each seat.

## Steps

1. Find the path. Depth-first order, left before right, so this is the first path found and not
   the shortest one.

       $ node game/godsweep.js --end fillzero --mask 37 --seed 2 --find bothzero
       first bothzero ending, mask 37 seed 2, 15 calls:
       Z zeus-4 L, H hades-4 L, Z zeus-1 R, H hades-3 L, Z god:hermes L, H god:demeter R, Z zeus-3 L, H god:chronos L, Z zeus-2 L, Z zeus-5 L, H hades-5 R, Z god:ares R, H hades-6 L, Z god:hera L, H god:apollo R
       path string: LLRLLRLLLLRRLLR

2. Replay it. The last line is the door.

       $ node game/godsweep.js --end fillzero --mask 37 --seed 2 --path LLRLLRLLLLRRLLR
       t1  Zeus  left  zeus-4      people 3 food 5 faith 5 coin 7  score 0-0
       t2  Hades left  hades-4     people 3 food 7 faith 5 coin 5  score 0-0
       t3  Zeus  right zeus-1      people 5 food 5 faith 5 coin 5  score 0-0
       t4  Hades left  hades-3     people 5 food 3 faith 7 coin 5  score 0-0
       t5  Zeus  left  god:hermes  people 5 food 3 faith 7 coin 6  score 0-0
       t6  Hades right god:demeter people 5 food 1 faith 7 coin 6  score 0-0
       t7  Zeus  left  zeus-3      people 7 food 1 faith 7 coin 4  score 1-0
       t8  Hades left  god:chronos people 7 food 1 faith 7 coin 4  score 1-0
       t9  Zeus  left  zeus-2      people 7 food 3 faith 5 coin 4  score 1-0
       t10 Zeus  left  zeus-5      people 5 food 3 faith 7 coin 4  score 1-0
       t11 Hades right hades-5     people 3 food 3 faith 7 coin 6  score 1-0
       t12 Zeus  right god:ares    people 3 food 3 faith 7 coin 6  score 1-0
       t13 Hades left  hades-6     people 3 food 1 faith 9 coin 6  score 1-0
       t14 Zeus  left  god:hera    people 1 food 1 faith 9 coin 6  score 1-0
       t15 Hades right god:apollo  people 0 food 0 faith 9 coin 6  score 1-0  OVER bothzero winner none

   Hades plays apollo right at people 1 / food 1 and empties one meter of each seat in the same
   call. `people` is Zeus's, `food` is his own. Scored a draw by the shipped rule.

3. Check what the position was worth before he chose it. Every value on the path is 0, and the
   position before the apollo call is 0 as well, so this particular path is a drawn game that ends
   in the drawn branch: it shows the door is reachable, and it does not show the door paying
   anyone.

       $ node game/godsweep.js --end fillzero --mask 37 --seed 2 --path LLRLLRLLLLRRLLR --values
       t13 Hades left  hades-6     people 3 food 1 faith 9 coin 6  score 1-0
            value 0  (positive = Zeus ahead)
       t14 Zeus  left  god:hera    people 1 food 1 faith 9 coin 6  score 1-0
            value 0  (positive = Zeus ahead)
       t15 Hades right god:apollo  people 0 food 0 faith 9 coin 6  score 1-0  OVER bothzero winner none
            value 0  (positive = Zeus ahead)

4. So the question the ruling turns on is a measurement, not a preference: does any row of the
   64 x 40 table move when the mutual-zero call is scored as a loss for whoever made it? The
   prediction, written before the run: no row moves, because optimal play does not enter the
   branch (0 of 64 at one seed). If rows move, the branch is entered somewhere in 2560 games and
   the ruling needs its own review instead of mine.

       $ node game/godsweep.js --end fillzero --seeds 40
       TABLE_DRAW

       $ node game/godsweep.js --end fillzero --bothzero causer --seeds 40
       TABLE_CAUSER

5. Ask how common it is, not only whether it exists. Depth-first over every choice, deal by
   deal, seeds 1 to 8 (512 deal-seed pairs):

   | seed | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
   |---|---|---|---|---|---|---|---|---|
   | deals with a bothzero path (of 64) | 0 | 2 | 0 | 10 | 13 | 20 | 14 | 0 |

   59 of 512 pairs, about one deal in nine, have some sequence of calls that ends in the branch,
   and the last call was `god:apollo` in 59 of 59 of them. So the branch is rare per deal, common
   enough across a table of deals that it cannot be called a corner case, and it has exactly one
   entry: apollo's refusal.

       $ for s in 2 4 5 6 7; do for m in $(seq 0 63); do
           t=$(node game/godsweep.js --end fillzero --mask $m --seed $s --find bothzero 2>/dev/null) \
             && echo "$t" | sed -n 2p | awk -F', ' '{print $NF}' | awk '{print $2}';
         done; done | sort | uniq -c
            59 god:apollo

6. The ruling I propose, for Atsu to agree or overrule: a call that empties both seats' own
   meters is a loss for the seat that made the call and a win for the other seat. Fillzero already
   says emptying your own meter loses; the seat that plays apollo right at that shape is emptying
   its own meter with its own hand. A draw would pay a seat for self-destruction, and in a
   two-player zero-sum game the mutual case has to break somewhere.

   Not proposed: changing apollo's model. Apollo's refusal touching a meter of each seat is what
   makes it interesting, and changing it moves every row in both tables. The rule goes on the
   ending, not on the card.
