import React from 'react';
import {
  BoxEvaluation,
  OrderConfig,
  RangeAnalysis,
  formatCents,
} from '../lib/optimizer';

interface PrintSheetsProps {
  config: OrderConfig;
  selectedEval: BoxEvaluation;
  rangeAnalysis: RangeAnalysis;
  isSimulatedExample: boolean;
  activePrintMode: 'quote' | 'kitchen';
}

export const PrintSheets: React.FC<PrintSheetsProps> = ({
  config,
  selectedEval,
  rangeAnalysis,
  isSimulatedExample,
  activePrintMode,
}) => {
  const today = new Date().toISOString().slice(0, 10);
  const totalPiecesPerBox = config.flavors.reduce((s, f) => s + f.piecesPerBox, 0);

  // Pick up to 3 sensible quote tiers: selected quantity + next profitable or best margin
  const quoteOptionsMap = new Map<number, BoxEvaluation>();
  quoteOptionsMap.set(selectedEval.boxCount, selectedEval);
  if (rangeAnalysis.nextBetterAfterCurrent) {
    quoteOptionsMap.set(
      rangeAnalysis.nextBetterAfterCurrent.boxCount,
      rangeAnalysis.nextBetterAfterCurrent
    );
  }
  if (rangeAnalysis.bestProfitRow) {
    quoteOptionsMap.set(rangeAnalysis.bestProfitRow.boxCount, rangeAnalysis.bestProfitRow);
  }
  const quoteOptions = Array.from(quoteOptionsMap.values()).sort(
    (a, b) => a.boxCount - b.boxCount
  );

  return (
    <div className="space-y-6">
      {/* CLIENT QUOTE SHEET */}
      <div
        className={`rounded-2xl border border-stone-200 bg-white p-6 sm:p-8 shadow-sm ${
          activePrintMode === 'quote' ? 'print-only-sheet block' : 'hidden'
        }`}
      >
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-stone-200 pb-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-[#9F2B2B]">
              Client Order Quote {isSimulatedExample ? '· Simulated Example' : ''}
            </p>
            <h2 className="mt-1 text-2xl font-bold text-stone-900">
              {config.bakeryName || 'Custom Bakery Quote'}
            </h2>
            <p className="mt-1 text-sm text-stone-600">{config.orderTitle}</p>
          </div>
          <div className="text-right text-sm text-stone-600">
            <p>
              <span className="font-semibold text-stone-800">Prepared For:</span>{' '}
              {config.clientName || 'Valued Client'}
            </p>
            <p>
              <span className="font-semibold text-stone-800">Quote Date:</span> {today}
            </p>
            {config.pickupDate && (
              <p>
                <span className="font-semibold text-stone-800">Target Pickup / Event:</span>{' '}
                {config.pickupDate}
              </p>
            )}
          </div>
        </div>

        <div className="mt-6">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-stone-700">
            Box Contents ({totalPiecesPerBox} {config.productType || 'pieces'} per box)
          </h3>
          <ul className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {config.flavors.map((f) => (
              <li
                key={f.id}
                className="flex items-center justify-between rounded-lg border border-stone-100 bg-stone-50 px-3 py-2 text-sm"
              >
                <span className="font-medium text-stone-800">{f.name}</span>
                <span className="text-stone-600">{f.piecesPerBox} pcs / box</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-6">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-stone-700">
            Order Quantity &amp; Pricing Options
          </h3>
          <table className="mt-2 w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-stone-200 text-xs uppercase text-stone-500">
                <th className="py-2.5 pr-3">Option</th>
                <th className="py-2.5 px-3">Boxes</th>
                <th className="py-2.5 px-3">Total Pieces</th>
                <th className="py-2.5 px-3">Price / Box</th>
                <th className="py-2.5 pl-3 text-right">Order Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {quoteOptions.map((opt) => {
                const isSelected = opt.boxCount === selectedEval.boxCount;
                const isRecommended =
                  rangeAnalysis.nextBetterAfterCurrent?.boxCount === opt.boxCount ||
                  (opt.meetsTargetMargin && !selectedEval.meetsTargetMargin);
                return (
                  <tr
                    key={opt.boxCount}
                    className={isRecommended ? 'bg-emerald-50/60 font-semibold' : ''}
                  >
                    <td className="py-3 pr-3">
                      {isSelected ? 'Selected Quantity' : 'Recommended Tier'}
                      {isRecommended && (
                        <span className="ml-2 inline-block rounded bg-emerald-100 px-1.5 py-0.5 text-[11px] font-semibold text-emerald-800">
                          Best Value
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-3">{opt.boxCount} boxes</td>
                    <td className="py-3 px-3">{opt.totalPiecesNeeded} pcs</td>
                    <td className="py-3 px-3">{formatCents(config.pricePerBoxCents)}</td>
                    <td className="py-3 pl-3 text-right font-bold text-stone-900">
                      {formatCents(opt.revenueCents)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="mt-6 rounded-xl border border-stone-200 bg-stone-50 p-4 text-xs leading-relaxed text-stone-600">
          <p className="font-semibold text-stone-800">Booking &amp; Deposit Terms</p>
          <p className="mt-1">
            • Quote valid for 7 days from {today}. A 50% non-refundable deposit confirms your
            baking slot; remaining balance due upon pickup/delivery.
          </p>
          <p className="mt-1">
            • All items are baked fresh to order in whole batches. Allergen notice: prepared in a
            kitchen that handles wheat, dairy, eggs, and tree nuts.
          </p>
        </div>
      </div>

      {/* KITCHEN PRODUCTION PLAN */}
      <div
        className={`rounded-2xl border border-stone-200 bg-white p-6 sm:p-8 shadow-sm ${
          activePrintMode === 'kitchen' ? 'print-only-sheet block' : 'hidden'
        }`}
      >
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-stone-200 pb-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-amber-800">
              Kitchen Production Plan {isSimulatedExample ? '· Simulated Example' : ''}
            </p>
            <h2 className="mt-1 text-2xl font-bold text-stone-900">
              {selectedEval.boxCount} Boxes — {config.orderTitle}
            </h2>
            <p className="mt-1 text-sm text-stone-600">
              Client: {config.clientName || 'N/A'} · Target Pickup: {config.pickupDate || 'TBD'}
            </p>
          </div>
          <div className="rounded-xl border border-stone-200 bg-stone-50 px-4 py-2.5 text-right text-sm">
            <p className="text-xs text-stone-500">Total Batches to Bake</p>
            <p className="text-xl font-bold text-stone-900">{selectedEval.totalBatches} batches</p>
          </div>
        </div>

        <div className="mt-6 overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-stone-200 text-xs uppercase text-stone-500">
                <th className="py-2.5 pr-3">Flavor / Item</th>
                <th className="py-2.5 px-2 text-right">Pcs / Box</th>
                <th className="py-2.5 px-2 text-right">Total Needed</th>
                <th className="py-2.5 px-2 text-right">Batch Yield</th>
                <th className="py-2.5 px-2 text-right">Batches to Bake</th>
                <th className="py-2.5 px-2 text-right">Total Baked</th>
                <th className="py-2.5 px-2 text-right">Leftovers</th>
                <th className="py-2.5 pl-2 text-right">Batch Cost</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {selectedEval.flavorBreakdown.map((row) => (
                <tr key={row.flavorId}>
                  <td className="py-3 pr-3 font-medium text-stone-900">{row.flavorName}</td>
                  <td className="py-3 px-2 text-right">{row.piecesPerBox}</td>
                  <td className="py-3 px-2 text-right">{row.piecesNeeded}</td>
                  <td className="py-3 px-2 text-right">{row.batchYieldPieces}</td>
                  <td className="py-3 px-2 text-right font-bold text-[#9F2B2B]">
                    {row.batchesToBake}
                  </td>
                  <td className="py-3 px-2 text-right">{row.totalPiecesBaked}</td>
                  <td className="py-3 px-2 text-right text-amber-800">{row.leftoverPieces}</td>
                  <td className="py-3 pl-2 text-right">{formatCents(row.totalFlavorCostCents)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-stone-300 font-bold text-stone-900">
                <td className="py-3 pr-3">Order Totals</td>
                <td className="py-3 px-2 text-right">{totalPiecesPerBox}</td>
                <td className="py-3 px-2 text-right">{selectedEval.totalPiecesNeeded}</td>
                <td className="py-3 px-2 text-right">—</td>
                <td className="py-3 px-2 text-right">{selectedEval.totalBatches}</td>
                <td className="py-3 px-2 text-right">{selectedEval.totalPiecesBaked}</td>
                <td className="py-3 px-2 text-right">{selectedEval.totalLeftoverPieces}</td>
                <td className="py-3 pl-2 text-right">
                  {formatCents(selectedEval.ingredientBatchCostCents)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-stone-200 p-3.5 text-sm">
            <p className="text-xs font-semibold uppercase text-stone-500">Packaging Checklist</p>
            <p className="mt-1 font-bold text-stone-900">
              {selectedEval.boxCount} boxes ({formatCents(config.packagingPerBoxCents)}/box ={' '}
              {formatCents(selectedEval.packagingTotalCents)})
            </p>
          </div>
          <div className="rounded-xl border border-stone-200 p-3.5 text-sm">
            <p className="text-xs font-semibold uppercase text-stone-500">Fixed Order Overhead</p>
            <p className="mt-1 font-bold text-stone-900">
              {formatCents(selectedEval.fixedOrderCostCents)}
            </p>
          </div>
          <div className="rounded-xl border border-stone-200 p-3.5 text-sm">
            <p className="text-xs font-semibold uppercase text-stone-500">
              Net Order Economics (Internal)
            </p>
            <p className="mt-1 font-bold text-emerald-800">
              Cost {formatCents(selectedEval.totalCostCents)} · Profit{' '}
              {formatCents(selectedEval.profitCents)} ({selectedEval.marginDisplay})
            </p>
          </div>
        </div>

        <p className="mt-4 text-xs text-stone-500">
          Accounting Basis: Whole-batch costing — all {selectedEval.totalLeftoverPieces} leftover
          pieces are fully absorbed into this order&apos;s ingredient cost (
          {formatCents(selectedEval.ingredientBatchCostCents)}).
        </p>
      </div>
    </div>
  );
};
