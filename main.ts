// BotArena sealed-bid strategy — how it chooses a bid
// ---------------------------------------------------
// A duel is 30 orders; each order needs `size` capacity units, costs
// 3 points per unit, and has a price ceiling. A valid bid is a whole
// number above 3*size, at most the ceiling, with size <= capacity left.
// The lowest valid bid wins; seat 1 wins ties. Same orders twice,
// seats swapped. This program answers one moment per input line and is
// a pure function of that line: no randomness, no clock, no state.
//
// Strategy note:
//  * Pass only when no valid bid exists, or when the order is a poor use
//    of scarce capacity: a large order whose ceiling leaves under ~1.8
//    points of margin per capacity unit early/mid duel, or a big order
//    paying only 1 point total while many orders remain. Capacity is
//    the real budget (24 units for 30 orders), so thin large orders are
//    skipped to keep units for better-margin orders.
//  * Otherwise bid cost + a fraction of the headroom (ceiling - cost).
//    The fraction is driven mainly by capacity scarcity, measured as
//    capacity left per order remaining (including this one): scarce
//    capacity bids a higher fraction (win only if well paid, preserve
//    units), plentiful capacity bids a lower fraction (win more orders
//    rather than strand units). Near the end this becomes a capacity
//    dump: with <=3 orders left the fraction is capped low, and on the
//    last order it bids the minimum valid price, since leftover
//    capacity is worthless and any profit beats none.
//  * Margin quality: an order with high margin per capacity unit is
//    worth securing, so the fraction drops (bid keener) as margin per
//    unit rises; a thin-margin order must pay a higher share of its
//    small headroom to be worth the units.
//  * Size efficiency: under scarcity, larger orders carry a small
//    fraction premium because they consume more of the budget at once
//    and are harder to replace; small orders are bid keener.
//  * Seat: seat 1 wins ties, so from seat 2 the bid is shaved by 1
//    point whenever that stays valid — an equal bid would lose anyway,
//    so the shave only turns ties into wins at a 1-point cost.
//  * The result is always clamped into [3*size+1, ceiling], so every
//    bid emitted is valid by construction.
import { readdirSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";

function clamp(x: number, lo: number, hi: number): number {
  return x < lo ? lo : x > hi ? hi : x;
}

// Returns a valid bid, or 0 for pass.
export function decide(
  order: number,
  size: number,
  ceiling: number,
  capacity: number,
  seat: number,
): number {
  const cost = 3 * size;
  const floor = cost + 1; // lowest valid bid
  if (size > capacity || ceiling <= cost) return 0; // no valid bid exists

  const headroom = ceiling - cost; // >= 1 here
  const marginPerUnit = headroom / size;
  const ordersLeft = 31 - order; // including this order, 1..30
  const ratio = capacity / ordersLeft; // capacity per remaining order

  // Skip poor uses of scarce capacity (never late: dump instead).
  if (ordersLeft > 5 && ratio < 0.9) {
    if (size >= 3 && marginPerUnit < 1.8) return 0;
    if (size >= 4 && headroom === 1 && ordersLeft > 10) return 0;
  }
  // Keep the very last units for a better order, unless this one pays well.
  if (capacity === size && ordersLeft > 8 && marginPerUnit < 1.5) return 0;

  // Base fraction of headroom demanded, from capacity scarcity.
  let f = clamp(0.82 - 0.18 * ratio, 0.12, 0.82);
  // High margin per unit: bid keener to secure it.
  f -= 0.15 * clamp((marginPerUnit - 2) / 6, 0, 1);
  // Large orders under scarcity carry a premium.
  f += 0.06 * (size - 1) * clamp(1 - ratio, 0, 1);
  // Late-duel capacity dump.
  if (ordersLeft <= 3) f = Math.min(f, 0.25);
  if (ordersLeft === 1) f = 0;

  let bid = cost + Math.max(1, Math.round(f * headroom));
  bid = clamp(bid, floor, ceiling);
  // Seat 2 loses ties to seat 1: shave 1 point if still valid.
  if (seat === 2 && bid > floor) bid -= 1;
  return bid;
}

function main(): void {
  const inputDir = process.env.MAKEFUN_INPUT_DIR || "/input";
  const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
  const files = readdirSync(inputDir).filter((name) => name.endsWith(".in"));
  if (files.length !== 1) throw new Error("expected exactly one .in file in input dir");
  const id = files[0].slice(0, -3);
  const text = readFileSync(join(inputDir, files[0]), "utf8");
  const lines = text.split("\n").filter((line) => line.trim() !== "");
  const n = Number(lines[0]);
  const answers: string[] = [];
  for (let i = 1; i <= n; i++) {
    const parts = lines[i].trim().split(/\s+/).map(Number);
    const bid = decide(parts[0], parts[1], parts[2], parts[3], parts[4]);
    answers.push(bid === 0 ? "pass" : String(bid));
  }
  mkdirSync(outputDir, { recursive: true });
  writeFileSync(join(outputDir, id + ".out"), answers.join("\n") + "\n", "utf8");
}

// Run only when executed directly (node main.ts), not when imported by tests.
if (process.argv[1] && process.argv[1].endsWith("main.ts")) main();
