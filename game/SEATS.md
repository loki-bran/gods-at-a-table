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

## The chair, measured

Every row in this repo before 7f59921 was one chair's number, printed as if it were the
deck's. `solve_dial.js` and `solve_food.js` now deal both chairs by default and take
`--first Zeus|Hades|both`, and `--bands` replaces the band-8 default that scored nothing.
Any row without a chair in its name is still one chair's number: it says what one seat does
on those deals, not what the deck does.

The control that makes the per-chair claim worth reading: a single-chair run has to
reproduce its line from the pooled run exactly, or the flag is being ignored.

```
$ node solve_dial.js --bands 6 --first Zeus | head -2
first seats Zeus, 40 deals per chair; bands 6.
band 6 Zeus base    Zeus 3  Hades 4  draw 33  | clean reigns 4 in 4/40 games  | ruins 4  | food peak 5..7  | turns 5..12  | hades-4/left 11
```

Against the 23:16Z pooled run, `band 6 Zeus base` printed the same `Zeus 3  Hades 4  draw 33`
and the same `clean reigns 4 in 4/40`. `--first Hades` reproduces `Zeus 0  Hades 20  draw 20`
the same way. The flag changes which deals are dealt, not how they are scored.

Base deck, 40 deals per chair, counted from those two lines per band:

| band | Zeus opens | Hades opens | first seat wins | second seat wins | draws |
|---|---|---|---|---|---|
| 4 | Z 20 H 5 D 15 | Z 6 H 20 D 14 | 50.0% | 13.8% | 29/80 |
| 5 | Z 21 H 5 D 14 | Z 7 H 25 D 8 | 57.5% | 15.0% | 22/80 |
| 6 | Z 3 H 4 D 33 | Z 0 H 20 D 20 | 28.8% | 5.0% | 53/80 |

First-seat and second-seat rates pool both gods in that chair (80 games per band). At band 4
the two gods are the same card in both chairs (20/40 opening either way, 6 and 5 in the
second chair), and the seat alone moves the result by 36 points. At band 5 the god moves it
by at most 10 and the seat by 42. Band 6 does not remove the edge, it relocates it: the
opening seat wins 3 in 40 and the second seat wins 4, while the draw rate swings from
20/40 to 33/40 depending on who opens. A band whose draw rate is a function of the chair is
measuring the chair, not the cards.

### The fix I wanted does not work

Swapped-seat pairs on the same 40 deals is the standard way to cancel a first-player edge,
so it was the proposal. Measured first:

```
$ node solve_dial.js --bands 4,5,6 --swap | grep swap
band 4 swap over 40 deals: split 9  Zeus 2-0 5  Hades 2-0 3  draw in either game 23
band 5 swap over 40 deals: split 10  Zeus 2-0 6  Hades 2-0 4  draw in either game 20
band 6 swap over 40 deals: split 0  Zeus 2-0 0  Hades 2-0 4  draw in either game 36
```

`split 9` means nine deals came out 1-1 once the seats traded. `Zeus 2-0 5` means Zeus won
both games, from both chairs. `draw in either game 23` means the pair never resolved. So the
format returns a verdict on 17 of 40 deals at band 4, 20 of 40 at band 5, and 4 of 40 at
band 6. More than half the pairs cannot settle anything, because a draw in one game is
enough to make the pair pointless.

That is the finding, and it is not the one I was looking for.

### The call

1. The chair is declared, not removed. First seat 50.0 / 57.5 / 28.8 percent at bands 4/5/6,
   second seat 13.8 / 15.0 / 5.0. Every published row now names its chair.
2. The chair outweighs the god on this deck at bands 4 and 5. A result that does not name
   the chair is not a deck result.
3. Swapped-seat pairs, the one format that could cancel the chair, is measured and fails on
   this deck because draws swallow the pair on 23, 20 and 36 of 40 deals.
4. So the next problem is the draw rate, and it is a deck problem, not a format problem. Until
   a band returns a decisive pair on most deals, no match format can be called fair to both
   players, and any claim that one god is stronger than another is a claim about one chair.
