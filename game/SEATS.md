# The seat question, before the deck rows

Two questions to settle before a 64-deal sweep is worth eleven minutes:

1. Can the "both seats at a wall on one call" case ever happen? It is printed as a draw and
   nobody has ruled on it.
2. When a run ends under `fillzero`, is the seat the rule named the seat that made the call?

`node seat_sweep.js 1000` answers both, and prints a control for each.

```
$ node seat_sweep.js 1000
A. FACES 24  LIVE METER VECTORS 6561  CALLS 314928
A. MAX WALLS ON ONE CALL  filled 1  zeroed 1
A. BOTH-SEAT WALLS SEEN   bothfill 0  bothzero 0
A. CONTROL doom face {people:+2, food:+2} at people 8 / food 8 -> bothfill {"filled":["Zeus","Hades"]}
```

Every face of the shipped deck, against every live meter vector (no meter already at 0 or 10),
run through `engine.move`: one call never puts two seats at a wall. The control is a face that
raises one meter of each seat in the same call, and it does reach `bothfill`. So the check can fail,
and what it says is that the deck never reaches the branch.

That follows from the engine's own rule 1: every call moves one meter +2 and one meter -2, so a
call raises at most one meter. Two seats filling on one call needs two raised meters. `bothfill`
and `bothzero` are unreachable, not unruled. A table column that prints `0` there is a dead column,
and the draw ruling on it has never been exercised by play.

```
B. band first  fill zero bothfill bothzero cards  |  Zeus Hades draw
B.  4   Zeus    526   364     0     0   110  |   536  432   32
B.  4   Hades   538   359     0     0   103  |   578  396   26
B.  6   Zeus    526   364     0     0   110  |   521  419   60
B.  6   Hades   538   359     0     0   103  |   552  387   61
B.  8   Zeus    526   364     0     0   110  |   502  392  106
B.  8   Hades   538   359     0     0   103  |   529  372   99
B. 10   Zeus    526   364     0     0   110  |   501  389  110
B. 10   Hades   538   359     0     0   103  |   526  371  103
B. CHECK kinds identical across bands 4/6/8/10: 2/2 seat-rows
B. CONTROL winners are not identical: draws by band 32 -> 60 -> 106 -> 110  (the band is live)
B. CHECK bothfill+bothzero across all four bands, both seats: 0 of 8000 runs
```

Under `fillzero` the band changes no ending. The run ends at the first wall, and the band only
enters the score, which only decides the runs that run out of cards. So a band axis on the ending
columns is a column, not a policy: four bands print the same fill/zero/deck rows. The band is live,
but only through the cards ending, where the draws go 32 to 110 as the band rises. If the 64-deal
sweep prints identical fill columns at band 6 and band 8, that is the rule, not a broken sweep.

Here is the whole of section C, from a run repeated twice with `cmp` clean, so a reader can diff
their own against it:

```
C. per seat, at the ending move: what the rule named against who moved
C. kind      runs  moved-to-win  moved-to-lose  moved, unnamed
C. fill       1064           693            371              0
C. zero        723           255            468              0
C. cards       213            56              0            157
```

Band 6, 1000 seeds per first seat, the random policy `fair_sweep.js` uses. `moved-to-lose` on a
fill means the seat that moved filled the *other* seat's meter to 10, and the rule gave the other
seat the win: 371 of 1064 fills, about a third. On a zero, `moved-to-lose` means the seat zeroed
its own meter: 468 of 723, about two thirds. So a per-seat fillzero tally counts whose card touched
the wall, not which seat played better.

`godsweep.js` plays optimally (exact alpha-beta), so its rows are a different animal from these.
**Prediction, to be scored on the first instrumented optimal run:** under optimal play,
`moved-to-lose` on both fill and zero collapses toward 0, because filling the other seat's meter
hands them the win and zeroing your own hands it away. Whatever nonzero is left is a forced move:
a hand where both faces hurt. If the instrumented sweep prints a large `moved-to-lose` under optimal
play, the search is scoring the wrong thing, not the deck being balanced that way.

## Limits, in the file's own words

- The baseline is a uniform random policy, not optimal play. It measures the instrument, not the
  deck.
- The god half of the deck is not run here. `godsweep.js` builds its own state and starts the sweep
  on require, so it cannot be imported; its six effects (lines 80 to 98) each add at most one
  positive meter, and that is a read of the file, not a run. A copy of the model here would be a
  second classifier.
- `ab()` in `godsweep.js` scores `bothfill` and `bothzero` as 0, a third dead branch. Harmless while
  the deck cannot reach it; a silent draw if a face ever raises two meters.
