export interface FlavorSpec {
  id: string;
  name: string;
  piecesPerBox: number;
  batchYieldPieces: number;
  batchCostCents: number;
}

export interface OrderConfig {
  bakeryName: string;
  clientName: string;
  orderTitle: string;
  productType: string;
  pickupDate: string;
  pricePerBoxCents: number;
  targetMarginPct: number;
  packagingPerBoxCents: number;
  fixedOrderCostCents: number;
  flavors: FlavorSpec[];
}

export interface FlavorProductionRow {
  flavorId: string;
  flavorName: string;
  piecesPerBox: number;
  piecesNeeded: number;
  batchYieldPieces: number;
  batchesToBake: number;
  totalPiecesBaked: number;
  leftoverPieces: number;
  batchCostCents: number;
  totalFlavorCostCents: number;
}

export interface BoxEvaluation {
  boxCount: number;
  revenueCents: number;
  ingredientBatchCostCents: number;
  packagingTotalCents: number;
  fixedOrderCostCents: number;
  totalCostCents: number;
  profitCents: number;
  marginPct: number; // exact float, e.g., 37.5, 23.333333...
  marginDisplay: string; // e.g., "37.5%"
  meetsTargetMargin: boolean;
  totalBatches: number;
  totalPiecesNeeded: number;
  totalPiecesBaked: number;
  totalLeftoverPieces: number;
  batchJumpFromPrev: boolean;
  batchJumpCostDeltaCents: number;
  profitDropFromPrev: boolean;
  flavorBreakdown: FlavorProductionRow[];
}

export interface RangeAnalysis {
  rows: BoxEvaluation[];
  minProfitableBoxCount: number | null;
  bestProfitRow: BoxEvaluation | null;
  bestMarginRow: BoxEvaluation | null;
  nextBetterAfterCurrent: BoxEvaluation | null;
}

export const SIMULATED_CHRISTMAS_EXAMPLE: {
  config: OrderConfig;
  currentBoxCount: number;
  rangeMin: number;
  rangeMax: number;
  assumptionsNote: string;
} = {
  config: {
    bakeryName: 'Warm Hearth Cottage Bakery',
    clientName: 'Maple Street Office Holiday Party',
    orderTitle: 'Christmas Cookie Box Assortment (12 Cookies / Box)',
    productType: 'Cookies',
    pickupDate: '2026-12-18',
    pricePerBoxCents: 1000, // $10.00 / box
    targetMarginPct: 35, // 35% target margin
    packagingPerBoxCents: 100, // $1.00 / box (kraft box, parchment, ribbon)
    fixedOrderCostCents: 2400, // $24.00 fixed order setup, oven prep & cleanup
    flavors: [
      {
        id: 'gingerbread',
        name: 'Spiced Gingerbread Men',
        piecesPerBox: 4,
        batchYieldPieces: 32,
        batchCostCents: 600, // $6.00 / full batch
      },
      {
        id: 'sugar',
        name: 'Vanilla Bean Sugar Cookies',
        piecesPerBox: 4,
        batchYieldPieces: 32,
        batchCostCents: 650, // $6.50 / full batch
      },
      {
        id: 'crinkle',
        name: 'Peppermint Chocolate Crinkles',
        piecesPerBox: 4,
        batchYieldPieces: 32,
        batchCostCents: 550, // $5.50 / full batch
      },
    ],
  },
  currentBoxCount: 9,
  rangeMin: 1,
  rangeMax: 16,
  assumptionsNote:
    'Simulated Example: 3 flavors × 4 cookies/box (12 cookies/box). Each whole batch yields 32 cookies (serves up to 8 boxes). Full batch ingredient sum = $18.00 ($6.00 + $6.50 + $5.50), packaging = $1.00/box, fixed order overhead = $24.00. Unsold leftover cookie costs are absorbed into this order.',
};

export function parseDollarsToCents(val: string | number): number {
  if (typeof val === 'number') {
    if (!Number.isFinite(val)) return 0;
    return Math.max(0, Math.round(val * 100));
  }
  const cleaned = val.replace(/[^0-9.-]/g, '');
  const parsed = Number.parseFloat(cleaned);
  if (!Number.isFinite(parsed) || parsed < 0) return 0;
  return Math.round(parsed * 100);
}

export function formatCents(cents: number, showSign = false): string {
  const isNeg = cents < 0;
  const abs = Math.abs(Math.round(cents));
  const dollars = Math.floor(abs / 100);
  const rem = abs % 100;
  const formatted = `$${dollars.toLocaleString('en-US')}.${String(rem).padStart(2, '0')}`;
  if (isNeg) return `-${formatted}`;
  if (showSign && cents > 0) return `+${formatted}`;
  return formatted;
}

export function formatMarginPct(profitCents: number, revenueCents: number): string {
  if (revenueCents <= 0) return '0.0%';
  const pct = (profitCents / revenueCents) * 100;
  return `${pct.toFixed(1)}%`;
}

export function evaluateBoxCount(
  config: OrderConfig,
  boxCountInput: number,
  prevEval?: BoxEvaluation
): BoxEvaluation {
  const boxCount = Math.max(1, Math.floor(boxCountInput));
  const pricePerBoxCents = Math.max(0, Math.round(config.pricePerBoxCents));
  const packagingPerBoxCents = Math.max(0, Math.round(config.packagingPerBoxCents));
  const fixedOrderCostCents = Math.max(0, Math.round(config.fixedOrderCostCents));

  const flavorBreakdown: FlavorProductionRow[] = config.flavors.map((f) => {
    const piecesPerBox = Math.max(0, Math.floor(f.piecesPerBox));
    const batchYieldPieces = Math.max(1, Math.floor(f.batchYieldPieces));
    const batchCostCents = Math.max(0, Math.round(f.batchCostCents));

    const piecesNeeded = boxCount * piecesPerBox;
    const batchesToBake = piecesNeeded > 0 ? Math.ceil(piecesNeeded / batchYieldPieces) : 0;
    const totalPiecesBaked = batchesToBake * batchYieldPieces;
    const leftoverPieces = totalPiecesBaked - piecesNeeded;
    const totalFlavorCostCents = batchesToBake * batchCostCents;

    return {
      flavorId: f.id,
      flavorName: f.name || 'Unnamed Item',
      piecesPerBox,
      piecesNeeded,
      batchYieldPieces,
      batchesToBake,
      totalPiecesBaked,
      leftoverPieces,
      batchCostCents,
      totalFlavorCostCents,
    };
  });

  const ingredientBatchCostCents = flavorBreakdown.reduce(
    (sum, row) => sum + row.totalFlavorCostCents,
    0
  );
  const totalBatches = flavorBreakdown.reduce((sum, row) => sum + row.batchesToBake, 0);
  const totalPiecesNeeded = flavorBreakdown.reduce((sum, row) => sum + row.piecesNeeded, 0);
  const totalPiecesBaked = flavorBreakdown.reduce((sum, row) => sum + row.totalPiecesBaked, 0);
  const totalLeftoverPieces = flavorBreakdown.reduce((sum, row) => sum + row.leftoverPieces, 0);

  const packagingTotalCents = boxCount * packagingPerBoxCents;
  const totalCostCents = ingredientBatchCostCents + packagingTotalCents + fixedOrderCostCents;
  const revenueCents = boxCount * pricePerBoxCents;
  const profitCents = revenueCents - totalCostCents;
  const marginPct = revenueCents > 0 ? (profitCents / revenueCents) * 100 : 0;
  const marginDisplay = formatMarginPct(profitCents, revenueCents);
  // Compare using exact integer ratio: profitCents * 100 >= revenueCents * targetMarginPct
  const meetsTargetMargin =
    revenueCents > 0 && profitCents * 100 >= revenueCents * config.targetMarginPct;

  const batchJumpCostDeltaCents = prevEval
    ? ingredientBatchCostCents - prevEval.ingredientBatchCostCents
    : 0;
  const batchJumpFromPrev = prevEval ? totalBatches > prevEval.totalBatches : false;
  const profitDropFromPrev = prevEval ? profitCents < prevEval.profitCents : false;

  return {
    boxCount,
    revenueCents,
    ingredientBatchCostCents,
    packagingTotalCents,
    fixedOrderCostCents,
    totalCostCents,
    profitCents,
    marginPct,
    marginDisplay,
    meetsTargetMargin,
    totalBatches,
    totalPiecesNeeded,
    totalPiecesBaked,
    totalLeftoverPieces,
    batchJumpFromPrev,
    batchJumpCostDeltaCents,
    profitDropFromPrev,
    flavorBreakdown,
  };
}

export function evaluateBoxRange(
  config: OrderConfig,
  minBoxes: number,
  maxBoxes: number,
  currentBoxCount?: number
): RangeAnalysis {
  const start = Math.max(1, Math.floor(minBoxes));
  const end = Math.max(start, Math.min(200, Math.floor(maxBoxes)));

  const rows: BoxEvaluation[] = [];
  let prev: BoxEvaluation | undefined = start > 1 ? evaluateBoxCount(config, start - 1) : undefined;

  for (let q = start; q <= end; q++) {
    const ev = evaluateBoxCount(config, q, prev);
    rows.push(ev);
    prev = ev;
  }

  let minProfitableBoxCount: number | null = null;
  let bestProfitRow: BoxEvaluation | null = null;
  let bestMarginRow: BoxEvaluation | null = null;

  for (const r of rows) {
    if (minProfitableBoxCount === null && r.meetsTargetMargin) {
      minProfitableBoxCount = r.boxCount;
    }
    if (!bestProfitRow || r.profitCents > bestProfitRow.profitCents) {
      bestProfitRow = r;
    }
    if (!bestMarginRow || r.marginPct > bestMarginRow.marginPct) {
      bestMarginRow = r;
    }
  }

  let nextBetterAfterCurrent: BoxEvaluation | null = null;
  if (currentBoxCount !== undefined) {
    const currentEval =
      rows.find((r) => r.boxCount === currentBoxCount) ?? evaluateBoxCount(config, currentBoxCount);
    nextBetterAfterCurrent =
      rows.find(
        (r) =>
          r.boxCount > currentBoxCount &&
          r.meetsTargetMargin &&
          r.profitCents > currentEval.profitCents
      ) ?? null;
  }

  return {
    rows,
    minProfitableBoxCount,
    bestProfitRow,
    bestMarginRow,
    nextBetterAfterCurrent,
  };
}
