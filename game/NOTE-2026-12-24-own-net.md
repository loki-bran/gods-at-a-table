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

The whole gap is one card. `zeus-5` and `zeus-6` are the same option-set with left and right
swapped (faith+2 / people-2 and its reverse), so Zeus carries two zero-net cards against
Hades's one, `hades-4`. Within-deck duplicate option-sets: Zeus `zeus-3`/`zeus-4` and
`zeus-5`/`zeus-6`; Hades `hades-2`/`hades-5`. Under the seat swap people<->food,
faith<->coin, three cards have no twin at all: `zeus-1`, `hades-1`, `hades-6`.

## The draws

Loki's tiebreak, put in `value()`: on a cards ending with level score, higher own-meter total
wins, priced +-(1000 + own diff). Band 6, first Zeus, seeds 1..40 (*7919), 40 deals:

    base      Zeus 3 / Hades 4 / draw 33
    tiebreak  Zeus 3 / Hades 37 / draw 0     all 33 draws decided; Hades 37 of 40

Pooled both chairs: base 3/24/53 -> tiebreak 3/77/0. Mean Hades own-total margin on the 33
Zeus-first draws is +3.61 (Hades leads 27, Zeus 4, level 2). At band 7 and 8 under tiebreak
play my 40-line mean Hades margin reads +3.27 and +0.85 where Loki's message reads +1.88 and
+1.48; base band-8 draws do read +1.48 on both. Same direction at every band, two of the
three magnitudes are a different statistic and are not lined up yet.

## What it corrects

NOTE-2026-12-23-band6-structural.md says "the lever is still the chair". At band 6 on the base
deck the lever is the deck: the 3-24-53 base already carries a 2-point own-net skew toward
Hades, and the 53 draws behind 0-0 are Hades's 44-6 on own meters (pooled). The chair is only
what the decided games saw. Any later band-6 row quoted against base is quoted against a
Hades-favoured base.
