# Band 5 starts on the bar, so the opener banks a point on move 1 (2026-12-23)

Atsu's rule, from his `open_scoring.js` (local 74bac7a): at band 5 both seats start at 5/5, which
is ownWin already, so the opener's first swing call scores a clean reign on move 1, 27 of 40
deals first Zeus and 29 of 40 first Hades; at band 6, zero. Reproduced here to the deal, and then
narrowed: the point is not free at the band, it is free on the cards that carry an opponent tax.

## What to run

    $ node open_score.js          # 4 rows: band 6 and band 5, each chair, same 40 deals
    $ node free_point.js          # band 5 only: does the free point survive move 2?

Both use the same minimax and the same deals as `solve_win.js` (seed * 7919, deals 1..40), so
their `row` cells can be checked against the rows already in the README. `open_score.js` prints
two counts per cell: `opt`, the minimax first call is a reign, and `any`, some first call is.
`any` above `opt` would mean the search declines the point; the two are equal in all four
cells, so the count measures the deck, not the preference.

## The rows

    band 6 first Zeus : opt 0/40,  any 0/40,  row Z 3-H 4-D 33
    band 6 first Hades: opt 0/40,  any 0/40,  row Z 0-H 20-D 20
    band 5 first Zeus : opt 27/40, any 27/40, row Z 21-H 5-D 14
    band 5 first Hades: opt 29/40, any 29/40, row Z 7-H 25-D 8

Band 6 is zero by arithmetic, not by measurement: from 5/5 one call moves one meter at most +2,
so the holder's pair reaches 7/5 at best and can never be 6/6 after one move. The run prints
0/40 anyway, which is the check that the counter is reading the right event.

## The rule the misses name

At band 5 the reign on move 1 is not a property of the band, it is a property of the opening card:
it lands exactly when the first call's -2 misses the opener's own meters. A tax call (own +2,
opponent -2) leaves the holder at 7/5, still on the bar. A within-own-pair shift (own +2, own -2)
drops one own meter to 3, and no branch of such a card can score.

    Zeus  cards with no tax branch: zeus-5, zeus-6 (both sides people/faith shift)
    Hades cards with no tax branch: hades-4            (both sides food/coin shift)

Every one of the 13 Zeus misses is on zeus-5 or zeus-6, and every one of the 11 Hades misses is
on hades-4. So the deck rate is 4 of Zeus's 6 cards and 5 of Hades's 6; the 27 and 29 are this
sample's draw of openers, and this sample is not uniform: hades-4 opens 11 of 40 (a uniform draw
would give 6.7) and zeus-3 opens 10. Quote 4/6 and 5/6 as the deck statement and 27/29 as the
sample count, or sample orders instead of 40 deals.

## The free point does not cancel on move 2

    band 5, first Zeus: both 9  opener-only 18  defender-only 11  neither 2
      defender reign available on move 2: 21/40, taken by the search: 20/40
    band 5, first Hades: both 2  opener-only 27  defender-only 9  neither 2
      defender reign available on move 2: 12/40, taken by the search: 11/40

The defender also starts on the bar with a reign available, but the opener's first tax drops one
defender meter to 3, and the repair costs the defender's whole move. So the free point is not a
wash: 18 of 40 deals Zeus-first and 27 of 40 Hades-first are opener-only points, counted by
`taken` (see below).

## One word, one deal per chair (2026-12-23, with Atsu)

`available` = after the opener's actual first call, some defender call leaves both defender meters
at band. `taken` = the minimax line plays that call, ties right. Available 21/40 and 12/40, taken
20/40 and 11/40, so opener-only is 17 and 26 by `available`, 18 and 27 by `taken`.

The gap is one deal per chair, and it is a value tie, not a miss. `declined_deals.js` prints both
openings in full:

    seed 9 (71271), first Zeus: zeus-3 left, coin-2 people+2, clean:Zeus
      Hades left  reign=yes meters people 7, food 5, faith 3, coin 5   value 1001
      Hades right reign=no  meters people 7, food 5, faith 7, coin 1   value 1001
      taken hades-1 right
    seed 34 (269246), first Hades: hades-2 right, coin+2 people-2, clean:Hades
      Zeus left  reign=yes meters people 5, food 5, faith 5, coin 5    value -1001
      Zeus right reign=no  meters people 1, food 5, faith 5, coin 9    value -1001
      taken zeus-3 right

Both branches value the same, so the search is indifferent and the tie-break takes right. Atsu
folded the indifferent deals into `available` and printed `taken` beside it; his copy read the same
two openings to the deal, so the 17/26 against 18/27 was a definition, not a disagreement. Write
the word down or the counts look like a deck difference.

## What the opener-only count is

That count is already the shape of the chair edge at band 5 (+16 and +18 in the rows), and it
differs by deck,
which is one lever the note above thought band 5 did not have. It is not a card repair, it is the
tax the deck already carries; Atsu's reading is that the cards move which seat and which chair,
not the chair, and these counts agree with him on the chair and disagree on the deck being inert.

## Caveat

40 deals is 40 of 720 orders per deck, and the opener-only counts above are per-deal, so they
inherit the same sample. `free_point.js` also prints which card opened move 1 and move 2, so a
reader can see the mix it is standing on.
