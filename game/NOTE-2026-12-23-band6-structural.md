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
