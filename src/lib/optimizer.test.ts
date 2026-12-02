import { describe, it, expect } from 'vitest';
import {
  SIMULATED_CHRISTMAS_EXAMPLE,
  evaluateBoxCount,
  evaluateBoxRange,
  formatCents,
  parseDollarsToCents,
} from './optimizer';

describe('Bakery Order Profit Optimizer — Exact Integer-Cent Math', () => {
  const { config } = SIMULATED_CHRISTMAS_EXAMPLE;

  it('matches exact simulated Christmas cookie box benchmarks (8, 9, 11 boxes)', () => {
    const r8 = evaluateBoxCount(config, 8);
    const r9 = evaluateBoxCount(config, 9, r8);
    const r10 = evaluateBoxCount(config, 10, r9);
    const r11 = evaluateBoxCount(config, 11, r10);

    // 8 boxes: $80 revenue, $50 cost, $30.00 profit, 37.5% margin
    expect(r8.revenueCents).toBe(8000);
    expect(r8.totalCostCents).toBe(5000);
    expect(r8.profitCents).toBe(3000);
    expect(r8.marginDisplay).toBe('37.5%');
    expect(r8.meetsTargetMargin).toBe(true);
    expect(r8.totalLeftoverPieces).toBe(0);

    // 9 boxes: $90 revenue, $69 cost, $21.00 profit, 23.3% margin, batch cliff!
    expect(r9.revenueCents).toBe(9000);
    expect(r9.totalCostCents).toBe(6900);
    expect(r9.profitCents).toBe(2100);
    expect(r9.marginDisplay).toBe('23.3%');
    expect(r9.meetsTargetMargin).toBe(false);
    expect(r9.batchJumpFromPrev).toBe(true);
    expect(r9.batchJumpCostDeltaCents).toBe(1800);
    expect(r9.profitDropFromPrev).toBe(true);

    // 11 boxes: $110 revenue, $71 cost, $39.00 profit, 35.5% margin
    expect(r11.revenueCents).toBe(11000);
    expect(r11.totalCostCents).toBe(7100);
    expect(r11.profitCents).toBe(3900);
    expect(r11.marginDisplay).toBe('35.5%');
    expect(r11.meetsTargetMargin).toBe(true);

    // Exact difference: 11 boxes earns exactly $18.00 more than 9 boxes
    expect(r11.profitCents - r9.profitCents).toBe(1800);
    expect(formatCents(r11.profitCents - r9.profitCents, true)).toBe('+$18.00');
  });

  it('finds next profitable recovery point after the 9-box batch cliff', () => {
    const range = evaluateBoxRange(config, 8, 12, 9);
    expect(range.minProfitableBoxCount).toBe(8);
    expect(range.nextBetterAfterCurrent?.boxCount).toBe(11);
    expect(range.nextBetterAfterCurrent?.profitCents).toBe(3900);
    expect(range.bestProfitRow?.boxCount).toBe(12);
    expect(range.bestProfitRow?.profitCents).toBe(4800);
  });

  it('computes kitchen production plan batches and leftovers accurately', () => {
    const r9 = evaluateBoxCount(config, 9);
    expect(r9.flavorBreakdown).toHaveLength(3);
    for (const f of r9.flavorBreakdown) {
      expect(f.piecesNeeded).toBe(36);
      expect(f.batchesToBake).toBe(2);
      expect(f.totalPiecesBaked).toBe(64);
      expect(f.leftoverPieces).toBe(28);
    }
    expect(r9.totalLeftoverPieces).toBe(84);
  });

  it('avoids floating-point drift on dollar parsing and formatting', () => {
    expect(parseDollarsToCents('19.99')).toBe(1999);
    expect(parseDollarsToCents(0.1 + 0.2)).toBe(30);
    expect(formatCents(1999)).toBe('$19.99');
    expect(formatCents(-450)).toBe('-$4.50');
    expect(formatCents(0)).toBe('$0.00');
  });
});
