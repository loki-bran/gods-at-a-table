# Band 6 is arithmetically a one-seat climb (2026-12-23, build day)

Atsu's p4 probe (same minimax as solve_win, symmetric line, a +-4 own-pair card,
40 deals x 2 chairs). Format Z-H-D out of 80:

    p4z  Zeus only                     37-3-40    Zeus 37 of 40 decided
    p4h  Hades only                     0-52-28   Hades 52 of 52
    p4b  both, zeus-5 L / hades-4 L     8-27-45   Hades 27 of 35
    p4s  both, zeus-1 L / hades-6 R    13-42-25   Hades 42 of 55
    control base                        3-24-53   matches solve.js "band 6+ pooled"

Read: the +-4 own-pair card is a band cut and a band raise in one move. Own pair +4 /
opponent pair -4 means the holder needs 4 fewer to reach band and the other needs 4 more.
At band 6 that is 8 vs 16. It is not asymmetry, it is the whole swing on one card, and the
opener cashes it. So the deck route at band 6 measures who reaches 12 first; the answer is
the chair.

Why band 6 cannot be balanced by cards: both seats holding band at once needs 4b units of
the 20 (each own pair >= b), so b <= 5. At b = 5 it is exactly all-four-at-5, the centre
point. At b >= 6 the seat at band holds >= 12 and the other <= 8, so it is never a
standoff, always a one-seat climb. The sum is <= 20 (clamping only lowers it), so the line
holds regardless of rails. This is arithmetic from the rules, not a run.

Consequence: the live bands for a both-seats rule are 4 and 5, where both-at-band is
reachable. The deck route's job there is to cancel the chair edge (+16 to +18) without
spiking draws. Two card candidates to measure, at band 5, both chairs, both decks, against
base 28-30-22:
  (a) +-2 pair swing: one own meter +2, one opponent meter -2 (threshold cut of 2).
  (b) +-2 within-own-pair shift: own pair sum unchanged (e.g. people+2 faith-2). A balancing
      card, not a swing: it helps a lopsided seat and does nothing to a balanced one, so it
      cannot decide by construction.

If (a) or (b) lands inside ~3 openings pooled with draws under ~30, the deck route lives.
If the swing still gives the opener ~4:1, the answer is the chair, not the deck.

## The card route measured: which meter the -4 lands on

`deck_route.js` turns one call into a pair-4 (own pair +2/+2, one opponent meter -4) and reruns the
band-6 search on the same 40 deals per chair. Base is the control and lands on the pooled row this
repo already prints, 3 / 24 / 53. Pooled, with the ruin endings named by the pinned meters the
engine records:

    base   Zeus 3  / Hades 24 / draw 53   clean 19  ruins 12  card-ends 68
    p4zf   Zeus 38 / Hades 3  / draw 39   clean 36  ruins 24  card-ends 56
    p4zc   Zeus 37 / Hades 4  / draw 39   clean 47  ruins 7   card-ends 73
    hm_p   Zeus 0  / Hades 52 / draw 28   clean 46  ruins 15  card-ends 65
    hm_f   Zeus 0  / Hades 53 / draw 27   clean 43  ruins 17  card-ends 63

p4zf is zeus-5 left with Hades food -4, p4zc the same card with coin -4, hm_p and hm_f are hades-4
left with Zeus people -4 and faith -4.

Food -4 and coin -4 are one game apart on the tally, 38 against 37 of 80. They are 17 apart on the
ending, 24 ruins against 7. The added ruins are Hades's, 23 of p4zf's 24, and 21 of those read
`food 0, coin 10`: the -4 holds one meter at the floor while the climb fills the other to the wall.
Base already ruins this way with the seat swapped, 8 of its 12 ruins are Zeus `people 10, faith 0`,
so the concentrated tax is the deck's existing failure mode, not a new one. Conservation makes it
structural: 20 points across four meters means a meter at 0 pushes its partner's pair up.

The Hades-side rows end the repair idea. Hades already takes 24 of 80 at band 6 and the -4 on a Zeus
meter leaves Zeus 0 of 80, so the concentrated shape cannot be the deck's fix for the seat that is
behind. Net: on the Zeus side it is a no-op on the tally, on the Hades side it removes a seat. The
lever is still the chair.

## Defects named, not fixed (2026-12-23)

Two README boxes print the one-chair `solve_food.js` output that the script stopped producing when
2c1f0a7 made it deal both chairs: the box at the "what the search says" section and the one in
"where the deck is lopsided". Each shows five one-chair rows plus three "vs base" lines that the
script no longer prints; it now prints seven pooled rows and a per-chair breakdown. The prose around
them is stale the same way: it reads "A vs base: 9 of 40 openings", which is today the Zeus-first
half of a pooled 17 of 80. They are named here and left standing, because the fix is a re-read of
the 12-03 cards and not a paste.

The `open_score.js` box was one of these until today: the script prints two more lines per band
(the opener draw and the per-deal misses) than the box showed, and the box now runs
`node open_score.js --rows`, which prints exactly the four summary lines.
