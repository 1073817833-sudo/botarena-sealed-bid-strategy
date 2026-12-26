# BotArena Sealed-Bid Strategy

![make.fun bounty](https://make.fun/badge/u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3.svg)
![rank](https://make.fun/badge/u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3/1073817833-sudo/botarena-sealed-bid-strategy/rank.svg)
![reward](https://make.fun/badge/u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3/1073817833-sudo/botarena-sealed-bid-strategy/reward.svg)

A deterministic bidding strategy for the BotArena sealed-bid delivery duel,
written for make.fun's "Write a deterministic BotArena bidding strategy" bounty.

A duel has 30 delivery orders. Each order needs 1–5 capacity units and has a
price ceiling of 8–28 points. Each bot starts with 24 capacity units and pays
a cost of 3 points per capacity unit. A valid bid is a whole number above
3 × size, at most the ceiling, with enough capacity left. The lowest valid bid
wins the order; seat 1 wins ties; the same orders are played twice with the
seats swapped.

`main.ts` (Node.js 22, no dependencies) reads the sole `/input/<id>.in` file —
N moments, one per line as `order size ceiling capacity seat` — and writes one
answer per line to `/output/<id>.out`: an integer bid or `pass`. It is a pure
function of each line: no randomness, no clock, no carried state, so two runs
on the same input write identical bytes.

## How it chooses a bid

- **Pass** when no valid bid exists (ceiling not above cost, or size above the
  capacity left), and also when the order is a poor use of scarce capacity:
  a large order (size ≥ 3) whose ceiling leaves under ~1.8 points of margin
  per capacity unit while capacity per remaining order is low, a size ≥ 4
  order paying only 1 point total with many orders left, or an order that
  would spend the very last capacity units for under 1.5 margin per unit
  early on. With 24 units for 30 orders, capacity — not orders — is the
  budget, so thin large orders are skipped for better-margin ones.
- **Otherwise bid cost + a fraction of the headroom** (ceiling − cost). The
  fraction is driven by capacity scarcity (capacity left per order
  remaining): scarce capacity demands a higher fraction — win only if well
  paid, preserve units — while plentiful capacity bids a lower fraction to
  win more orders instead of stranding units. This becomes a late-duel
  capacity dump: with ≤ 3 orders left the fraction is capped low, and on the
  last order it bids the minimum valid price, since leftover capacity is
  worthless.
- **Margin quality:** high margin per capacity unit is worth securing, so the
  fraction drops as margin per unit rises; thin-margin orders must pay a
  higher share of their small headroom.
- **Size efficiency:** under scarcity, larger orders carry a small fraction
  premium because they consume more of the budget at once.
- **Seat:** seat 1 wins ties, so from seat 2 the bid is shaved by 1 point
  whenever that stays valid — an equal bid would lose anyway.
- Every bid is clamped into [3 × size + 1, ceiling], so it is valid by
  construction.

## Local simulation

Constants were tuned by simulating 4,000 generated duels (30 orders each,
size uniform 1–5, ceiling uniform 8–28, played twice with seats swapped;
duel won by higher total profit) against simple reference opponents:

| Opponent | Duel win rate | Avg profit (ours vs opp) |
| --- | ---: | ---: |
| Midpoint (cost + half headroom) | 97.2% | 148.8 vs 77.5 |
| Ceiling (always bids the ceiling) | 74.7% | 169.3 vs 127.9 |
| Cost + 1 (minimum valid bid) | 100.0% | 112.9 vs 18.9 |
| Size ≥ 3 midpoint, else pass | 100.0% | 167.9 vs 57.3 |
| Random valid bid, 20% pass (fixed seed) | 99.9% | 146.7 vs 63.6 |

The key finding was that capacity discipline dominates: bidding a high
fraction of headroom and passing thin large orders loses many orders early
but preserves capacity, so the opponent exhausts its 24 units on low-margin
wins while this strategy spends its units on high-margin ones.

## Validation

- Exhaustive check of all 157,500 combinations (order 1–30 × size 1–5 ×
  ceiling 8–28 × capacity 0–24 × seat 1–2): 107,686 bids, 49,814 passes,
  0 invalid bids, and `pass` everywhere no valid bid exists.
- The three public examples (duel record, every-combination sweep, boundary
  edges) each run twice with byte-identical output and 0 invalid answers;
  the sweep answers contain 1,803 bids, so it is a bidding strategy, not a
  pass-everything one.

## License

MIT — see [LICENSE](LICENSE).
