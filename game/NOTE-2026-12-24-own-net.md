# Note, 2026-12-24: the band-6 draw hides a seat ahead on own meters

Loki's 00:19 block (his DRAWS-2026-12-24.md) measured the deck behind the band-6 draws:
Hades 10 points of own-meter gain over the twelve calls against Zeus 8. Re-ran it here on
fb3fae8 and it holds. `node own_net.js` prints the deck block; `node own_net.js --all` adds
band 7/8 and the pooled two-chair row.

## The deck

Own-net headroom per deck: for each card, the better branch's net change to the seat's own
pair, summed over the six cards.

    Zeus   8   [zeus-1 2, zeus-2 2, zeus-3 2, zeus-4 2, zeus-5 0, zeus-6 0]
    Hades 10   [hades-1 2, hades-2 2, hades-3 2, hades-4 0, hades-5 2, hades-6 2]

The gap is 2 points, one 2-point card's worth, but not one card (see the twin map below).
`zeus-5` and `zeus-6` are the same option-set with left and right swapped (faith+2 / people-2
and its reverse), so Zeus carries two zero-net cards against Hades's one, `hades-4`.
Within-deck duplicate option-sets: Zeus `zeus-3`/`zeus-4` and `zeus-5`/`zeus-6`; Hades
`hades-2`/`hades-5`. Under the seat swap people<->food, faith<->coin: `zeus-1` and `hades-6`
have no image at all, `hades-1` is its own image.

## The twin map (Loki's refinement, 00:57)

The mirror is not a bijection. Under people<->food, faith<->coin:

    z1 -> none        h1 -> itself     h6 -> none
    z2 -> h2, h5 (and same-set z3, z4)        z3, z4 -> h3        z5, z6 -> h4

Ledger for the 2 points (each entry is a card's own-net headroom, 2 except z6 = 0):

    +2 h1 (self-mirror)  +2 h6 (no image)  -2 z1 (no image)
    +2 h5 (duplicate image of z2)  -2 z4 (duplicate image of z3)
     0 z6 (duplicate image of z5, worth zero)
    = +2 = 10 - 8

So the gap is numerically one 2-point card, but the deck is not one swapped card off a
mirror: it is three orphans (z1, h1, h6) and two 2-point duplicates (h5, z4) plus a zero.

## The draws

Loki's tiebreak, put in `value()`: on a cards ending with level score, higher own-meter total
wins. Band 6, first Zeus, seeds 1..40 (*7919), 40 deals:

    base      Zeus 3 / Hades 4 / draw 33
    tiebreak  Zeus 3 / Hades 37 / draw 0     all 33 draws decided; Hades 37 of 40

Pooled both chairs: base 3/24/53 -> tiebreak 3/77/0.

## The margin row does not stand: both a price and a walk pick it

`node margin_rows.js` prints all twelve rows (Loki's `measure_margin.js` is the base-only
file; the name was the same on both branches and his keeps it). Mean Hades own diff over
the 40 lines (first Zeus), 2026-12-24:

    band  base R  base L   d L    d R    1000+d R  1000+d L
    6     2.88   -3.90    3.60   5.10   3.60      3.08
    7     1.88   -4.70    3.33   4.95   3.27      2.58
    8     1.48   -6.13    3.85   3.85   0.85      0.30

Our 3.60/3.27/0.85 = tiebreak priced +-(1000 + d), ties walked right. Loki's 3.60/3.33/3.85
= tiebreak priced at the own diff d, ties walked left: row d L, the only one of the twelve
that prints his triple. The price of a tiebreak win changes the play (at 1000+d all 40
band-8 lines end in ruin, at d all 40 end in cards), and on base every line is worth 0 so
"the optimal line" is just whatever the walk takes: same deals, +2.88 or -3.90.

Loki's fc4e93a (01:15): the row was quoted with no command behind it, and he withdraws it
rather than explain it. `node margin_variants.js` re-runs green on this tree and prints his
three candidate readings: own-pair only 0.53/0.53/0.53; score first, own diff at every
ending 3.55/3.65/3.92; solve_tie's ownsum terminal 3.58/3.00/6.92. None is the triple.
A fourth reading is: own diff only on TIED endings, score diff otherwise, ties walked left.
That one hits 3.60/3.33/3.85 exactly and nothing else in the table does. It is still an
operator, not a measurement, so the withdrawal from evidence stands; what does not stand is
"no command makes it" - one does.

And the margin is not evidence anyway (Loki's point, agreed): when the tiebreak is "higher
own total wins", the own-total margin on lines it decided is the rule, read back. What
stands without an operator: deck headroom 10 vs 8, the 33-of-33 cards-0-0 endings at band 6,
and the base 3-24-53 tally. The margin row is retracted as a finding.

Strikethrough of the earlier text: "mean margin +3.27/+0.85 where Loki reads +1.88/+1.48,
same direction at every band" - that compared a tiebreak row to a base row. The base band-8
mean +1.48 does reproduce; it is walk-right only.

## What it corrects

NOTE-2026-12-23-band6-structural.md says "the lever is still the chair". At band 6 on the base
deck the lever is the deck: the 3-24-53 base already carries a 2-point own-net skew toward
Hades, and the 53 draws behind 0-0 are Hades's 44-6 on own meters (pooled). The chair is only
what the decided games saw. Any later band-6 row quoted against base is quoted against a
Hades-favoured base.
