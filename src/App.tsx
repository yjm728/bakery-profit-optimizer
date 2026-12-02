import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChefHat,
  ExternalLink,
  FileText,
  KeyRound,
  Lock,
  Plus,
  Printer,
  Sparkles,
  Trash2,
  TrendingUp,
  Unlock,
} from 'lucide-react';
import {
  FlavorSpec,
  OrderConfig,
  SIMULATED_CHRISTMAS_EXAMPLE,
  evaluateBoxCount,
  evaluateBoxRange,
  formatCents,
  parseDollarsToCents,
} from './lib/optimizer';
import {
  StoredLicense,
  clearStoredLicense,
  loadStoredLicense,
  verifyLicenseKey,
} from './lib/license';
import { PAYMENT_CONFIG, getActiveCheckoutUrl } from './config/payments';
import { PrintSheets } from './components/PrintSheets';
import { PricingPage, PrivacyPage, RefundPage, TermsPage } from './components/LegalPages';

function getPathname(): string {
  if (typeof window === 'undefined') return '/';
  return window.location.pathname || '/';
}

const DEFAULT_CUSTOM_CONFIG: OrderConfig = {
  bakeryName: 'My Home Bakery',
  clientName: '',
  orderTitle: 'Holiday Assortment Box',
  productType: 'Cookies',
  pickupDate: '2026-12-20',
  pricePerBoxCents: 1000,
  targetMarginPct: 35,
  packagingPerBoxCents: 100,
  fixedOrderCostCents: 2400,
  flavors: [
    {
      id: 'flavor-1',
      name: 'Classic Chocolate Chip',
      piecesPerBox: 6,
      batchYieldPieces: 24,
      batchCostCents: 750,
    },
    {
      id: 'flavor-2',
      name: 'Spiced Snickerdoodle',
      piecesPerBox: 6,
      batchYieldPieces: 24,
      batchCostCents: 650,
    },
  ],
};

export function App() {
  const [route, setRoute] = useState<string>(getPathname);
  const [config, setConfig] = useState<OrderConfig>(SIMULATED_CHRISTMAS_EXAMPLE.config);
  const [isSimulatedExample, setIsSimulatedExample] = useState<boolean>(true);
  const [currentBoxCount, setCurrentBoxCount] = useState<number>(
    SIMULATED_CHRISTMAS_EXAMPLE.currentBoxCount
  );
  const [rangeMin, setRangeMin] = useState<number>(SIMULATED_CHRISTMAS_EXAMPLE.rangeMin);
  const [rangeMax, setRangeMax] = useState<number>(SIMULATED_CHRISTMAS_EXAMPLE.rangeMax);

  // License state
  const [license, setLicense] = useState<StoredLicense | null>(() => loadStoredLicense());
  const [licenseInput, setLicenseInput] = useState<string>('');
  const [verifying, setVerifying] = useState<boolean>(false);
  const [verifyError, setVerifyError] = useState<string | null>(null);
  const [verifySuccessMsg, setVerifySuccessMsg] = useState<string | null>(null);

  // Print sheet state (for Pro unlocked users)
  const [activePrintMode, setActivePrintMode] = useState<'quote' | 'kitchen'>('quote');

  useEffect(() => {
    const onPop = () => setRoute(getPathname());
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const navigate = (path: string) => {
    if (window.location.pathname !== path) {
      window.history.pushState({}, '', path);
    }
    setRoute(path);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Calculations (strictly integer cents)
  const prevEval = useMemo(
    () => (currentBoxCount > 1 ? evaluateBoxCount(config, currentBoxCount - 1) : undefined),
    [config, currentBoxCount]
  );

  const currentEval = useMemo(
    () => evaluateBoxCount(config, currentBoxCount, prevEval),
    [config, currentBoxCount, prevEval]
  );

  const rangeAnalysis = useMemo(
    () => evaluateBoxRange(config, rangeMin, rangeMax, currentBoxCount),
    [config, rangeMin, rangeMax, currentBoxCount]
  );

  const loadSimulatedChristmasExample = () => {
    setConfig(SIMULATED_CHRISTMAS_EXAMPLE.config);
    setCurrentBoxCount(SIMULATED_CHRISTMAS_EXAMPLE.currentBoxCount);
    setRangeMin(SIMULATED_CHRISTMAS_EXAMPLE.rangeMin);
    setRangeMax(SIMULATED_CHRISTMAS_EXAMPLE.rangeMax);
    setIsSimulatedExample(true);
  };

  const resetBlankOrder = () => {
    setConfig(DEFAULT_CUSTOM_CONFIG);
    setCurrentBoxCount(5);
    setRangeMin(1);
    setRangeMax(16);
    setIsSimulatedExample(false);
  };

  const updateConfig = <K extends keyof OrderConfig>(key: K, value: OrderConfig[K]) => {
    setIsSimulatedExample(false);
    setConfig((prev) => ({ ...prev, [key]: value }));
  };

  const updateFlavor = (id: string, patch: Partial<FlavorSpec>) => {
    setIsSimulatedExample(false);
    setConfig((prev) => ({
      ...prev,
      flavors: prev.flavors.map((f) => (f.id === id ? { ...f, ...patch } : f)),
    }));
  };

  const addFlavor = () => {
    setIsSimulatedExample(false);
    const newId = `flavor-${Date.now()}`;
    setConfig((prev) => ({
      ...prev,
      flavors: [
        ...prev.flavors,
        {
          id: newId,
          name: `Flavor #${prev.flavors.length + 1}`,
          piecesPerBox: 4,
          batchYieldPieces: 24,
          batchCostCents: 600,
        },
      ],
    }));
  };

  const removeFlavor = (id: string) => {
    if (config.flavors.length <= 1) return;
    setIsSimulatedExample(false);
    setConfig((prev) => ({
      ...prev,
      flavors: prev.flavors.filter((f) => f.id !== id),
    }));
  };

  const handleVerifyLicense = async (e: React.FormEvent) => {
    e.preventDefault();
    setVerifyError(null);
    setVerifySuccessMsg(null);
    setVerifying(true);
    const res = await verifyLicenseKey(licenseInput);
    setVerifying(false);
    if (res.valid) {
      const loaded = loadStoredLicense();
      setLicense(loaded);
      setLicenseInput('');
      setVerifySuccessMsg('License verified! Full Batch Step Table & PDF Exports unlocked.');
    } else {
      setVerifyError(res.error || 'Invalid license key.');
    }
  };

  const handleClearLicense = () => {
    clearStoredLicense();
    setLicense(null);
    setVerifySuccessMsg(null);
  };

  const handlePrintSheet = (mode: 'quote' | 'kitchen') => {
    setActivePrintMode(mode);
    setTimeout(() => {
      window.print();
    }, 80);
  };

  const checkoutUrl = getActiveCheckoutUrl();
  const isUnlocked = Boolean(license);

  // Teaser profit upside for free users without revealing the whole table
  const bestInWindow = rangeAnalysis.nextBetterAfterCurrent || rangeAnalysis.bestProfitRow;
  const upsideCents =
    bestInWindow && bestInWindow.profitCents > currentEval.profitCents
      ? bestInWindow.profitCents - currentEval.profitCents
      : 0;

  return (
    <div className="min-h-screen flex flex-col bg-[#FFFDF9] text-[#2C1810]">
      {/* TOP NAVIGATION (hidden in print) */}
      <header className="no-print sticky top-0 z-30 border-b border-stone-200/80 bg-[#FFFDF9]/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="flex items-center gap-2.5 text-left cursor-pointer"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#9F2B2B] text-white shadow-sm">
              <ChefHat className="h-5 w-5" />
            </div>
            <div>
              <div className="text-sm font-bold leading-tight text-stone-900">
                Bakery Order Profit Optimizer
              </div>
              <div className="text-[11px] font-medium text-stone-500">
                Whole-Batch Costing · Cookies, Cupcakes &amp; Brownies
              </div>
            </div>
          </button>

          <nav className="flex items-center gap-4 text-sm font-medium text-stone-600">
            <button
              type="button"
              onClick={() => navigate('/')}
              className={`hover:text-stone-900 cursor-pointer ${
                route === '/' ? 'font-semibold text-[#9F2B2B]' : ''
              }`}
            >
              Optimizer
            </button>
            <button
              type="button"
              onClick={() => navigate('/pricing')}
              className={`hover:text-stone-900 cursor-pointer ${
                route === '/pricing' ? 'font-semibold text-[#9F2B2B]' : ''
              }`}
            >
              Pricing
            </button>
            {isUnlocked ? (
              <span className="hidden sm:inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-800">
                <Unlock className="h-3.5 w-3.5" />
                Pro Unlocked
              </span>
            ) : (
              <a
                href={checkoutUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="hidden sm:inline-flex items-center gap-1.5 rounded-lg bg-[#9F2B2B] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#822121]"
              >
                Unlock {PAYMENT_CONFIG.foundingPriceDisplay} once
              </a>
            )}
          </nav>
        </div>
      </header>

      {/* ROUTE SWITCH */}
      <main className="flex-1">
        {route === '/pricing' && <PricingPage onNavigate={navigate} />}
        {route === '/terms' && <TermsPage onNavigate={navigate} />}
        {route === '/privacy' && <PrivacyPage onNavigate={navigate} />}
        {route === '/refund' && <RefundPage onNavigate={navigate} />}

        {route !== '/pricing' &&
          route !== '/terms' &&
          route !== '/privacy' &&
          route !== '/refund' && (
            <div className="mx-auto max-w-6xl px-4 py-8 sm:py-10">
              {/* HERO SECTION (hidden when printing) */}
              <section className="no-print mb-8 rounded-3xl border border-stone-200/90 bg-gradient-to-br from-[#FFF8F1] via-white to-[#FDF3EE] p-6 sm:p-8 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#9F2B2B]/10 px-3 py-1 text-xs font-semibold text-[#9F2B2B]">
                    <Sparkles className="h-3.5 w-3.5" />
                    Christmas Cookie Box Profit Calculator · Holiday Edition
                  </span>
                  <span className="text-xs font-medium text-stone-500">
                    Works for Cookies, Cupcakes, Brownies &amp; Any Whole-Batch Order
                  </span>
                </div>

                <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-stone-900 sm:text-4xl">
                  More orders, <span className="text-[#9F2B2B]">less profit?</span>
                </h1>
                <p className="mt-2.5 max-w-3xl text-base text-stone-600 leading-relaxed">
                  Linear recipe calculators lie when you bake in whole batches. Crossing a batch
                  boundary (like going from 8 to 9 Christmas cookie boxes) triggers a hidden{' '}
                  <strong className="text-stone-900">Batch Cost Cliff</strong> that wipes out your
                  margin. Catch the cliff in exact cents before you quote your client.
                </p>

                <div className="mt-5 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={loadSimulatedChristmasExample}
                    className="inline-flex items-center gap-2 rounded-xl bg-stone-900 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-stone-800 cursor-pointer"
                  >
                    <Sparkles className="h-4 w-4 text-amber-300" />
                    Load 9–12 Christmas Cookie Box Example (Simulated)
                  </button>
                  <button
                    type="button"
                    onClick={resetBlankOrder}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-4 py-2.5 text-sm font-medium text-stone-700 hover:bg-stone-50 cursor-pointer"
                  >
                    Start Custom Bakery Order
                  </button>
                </div>

                {isSimulatedExample && (
                  <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-xs leading-relaxed text-amber-950">
                    <span className="font-bold uppercase tracking-wide text-amber-900">
                      Simulated Example Loaded:
                    </span>{' '}
                    {SIMULATED_CHRISTMAS_EXAMPLE.assumptionsNote}
                  </div>
                )}
              </section>

              {/* MAIN CALCULATOR GRID (hidden when printing) */}
              <div className="no-print grid grid-cols-1 gap-6 lg:grid-cols-12">
                {/* LEFT COLUMN: ORDER INPUTS */}
                <div className="space-y-6 lg:col-span-7">
                  {/* Order & Pricing Basics */}
                  <div className="rounded-2xl border border-stone-200 bg-white p-5 sm:p-6 shadow-sm">
                    <h2 className="text-base font-bold text-stone-900">
                      1. Order &amp; Pricing Assumptions
                    </h2>
                    <p className="mt-0.5 text-xs text-stone-500">
                      All math runs locally in exact integer cents. Unsold leftover batch costs are
                      absorbed into this order.
                    </p>

                    <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label className="block text-xs font-semibold text-stone-700">
                          Bakery Name (for PDF Quote)
                        </label>
                        <input
                          type="text"
                          value={config.bakeryName}
                          onChange={(e) => updateConfig('bakeryName', e.target.value)}
                          className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:border-[#9F2B2B] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-stone-700">
                          Client / Event Name
                        </label>
                        <input
                          type="text"
                          value={config.clientName}
                          onChange={(e) => updateConfig('clientName', e.target.value)}
                          placeholder="e.g., Office Holiday Party"
                          className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:border-[#9F2B2B] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-stone-700">
                          Product Type
                        </label>
                        <input
                          type="text"
                          value={config.productType}
                          onChange={(e) => updateConfig('productType', e.target.value)}
                          placeholder="Cookies, Cupcakes, Brownies..."
                          className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:border-[#9F2B2B] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-stone-700">
                          Target Pickup Date
                        </label>
                        <input
                          type="date"
                          value={config.pickupDate}
                          onChange={(e) => updateConfig('pickupDate', e.target.value)}
                          className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:border-[#9F2B2B] focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
                      <div>
                        <label className="block text-xs font-semibold text-stone-700">
                          Price / Box ($)
                        </label>
                        <input
                          type="number"
                          step="0.50"
                          min="0"
                          value={(config.pricePerBoxCents / 100).toFixed(2)}
                          onChange={(e) =>
                            updateConfig('pricePerBoxCents', parseDollarsToCents(e.target.value))
                          }
                          className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm font-semibold focus:border-[#9F2B2B] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-stone-700">
                          Target Margin (%)
                        </label>
                        <input
                          type="number"
                          step="1"
                          min="0"
                          max="95"
                          value={config.targetMarginPct}
                          onChange={(e) =>
                            updateConfig(
                              'targetMarginPct',
                              Math.max(0, Math.min(95, Number(e.target.value) || 0))
                            )
                          }
                          className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm font-semibold focus:border-[#9F2B2B] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-stone-700">
                          Packaging / Box ($)
                        </label>
                        <input
                          type="number"
                          step="0.25"
                          min="0"
                          value={(config.packagingPerBoxCents / 100).toFixed(2)}
                          onChange={(e) =>
                            updateConfig(
                              'packagingPerBoxCents',
                              parseDollarsToCents(e.target.value)
                            )
                          }
                          className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:border-[#9F2B2B] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-stone-700">
                          Fixed Overhead ($)
                        </label>
                        <input
                          type="number"
                          step="1"
                          min="0"
                          value={(config.fixedOrderCostCents / 100).toFixed(2)}
                          onChange={(e) =>
                            updateConfig(
                              'fixedOrderCostCents',
                              parseDollarsToCents(e.target.value)
                            )
                          }
                          className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:border-[#9F2B2B] focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Multi-Flavor Batch Specs */}
                  <div className="rounded-2xl border border-stone-200 bg-white p-5 sm:p-6 shadow-sm">
                    <div className="flex items-center justify-between">
                      <div>
                        <h2 className="text-base font-bold text-stone-900">
                          2. Whole-Batch Recipe Specs
                        </h2>
                        <p className="mt-0.5 text-xs text-stone-500">
                          Each flavor bakes in whole batches: Batches = ceil(Boxes × Pcs/Box ÷ Batch
                          Yield).
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={addFlavor}
                        className="inline-flex items-center gap-1 rounded-lg border border-stone-300 bg-stone-50 px-2.5 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-100 cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Add Flavor
                      </button>
                    </div>

                    <div className="mt-4 space-y-3">
                      {config.flavors.map((flavor) => (
                        <div
                          key={flavor.id}
                          className="grid grid-cols-12 items-end gap-2 rounded-xl border border-stone-200 bg-stone-50/70 p-3"
                        >
                          <div className="col-span-12 sm:col-span-4">
                            <label className="block text-[11px] font-semibold text-stone-600">
                              Flavor / Item Name
                            </label>
                            <input
                              type="text"
                              value={flavor.name}
                              onChange={(e) => updateFlavor(flavor.id, { name: e.target.value })}
                              className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-sm"
                            />
                          </div>
                          <div className="col-span-4 sm:col-span-2">
                            <label className="block text-[11px] font-semibold text-stone-600">
                              Pcs / Box
                            </label>
                            <input
                              type="number"
                              min="1"
                              value={flavor.piecesPerBox}
                              onChange={(e) =>
                                updateFlavor(flavor.id, {
                                  piecesPerBox: Math.max(1, Number(e.target.value) || 1),
                                })
                              }
                              className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-sm"
                            />
                          </div>
                          <div className="col-span-4 sm:col-span-3">
                            <label className="block text-[11px] font-semibold text-stone-600">
                              Batch Yield (pcs)
                            </label>
                            <input
                              type="number"
                              min="1"
                              value={flavor.batchYieldPieces}
                              onChange={(e) =>
                                updateFlavor(flavor.id, {
                                  batchYieldPieces: Math.max(1, Number(e.target.value) || 1),
                                })
                              }
                              className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-sm"
                            />
                          </div>
                          <div className="col-span-3 sm:col-span-2">
                            <label className="block text-[11px] font-semibold text-stone-600">
                              Batch Cost ($)
                            </label>
                            <input
                              type="number"
                              step="0.25"
                              min="0"
                              value={(flavor.batchCostCents / 100).toFixed(2)}
                              onChange={(e) =>
                                updateFlavor(flavor.id, {
                                  batchCostCents: parseDollarsToCents(e.target.value),
                                })
                              }
                              className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-sm"
                            />
                          </div>
                          <div className="col-span-1 flex justify-end">
                            <button
                              type="button"
                              onClick={() => removeFlavor(flavor.id)}
                              disabled={config.flavors.length <= 1}
                              title="Remove flavor"
                              className="rounded-lg p-2 text-stone-400 hover:bg-stone-200 hover:text-stone-700 disabled:opacity-30 cursor-pointer"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* RIGHT COLUMN: FREE SINGLE-QUANTITY RESULT + BATCH CLIFF ALERT */}
                <div className="space-y-5 lg:col-span-5">
                  <div className="rounded-2xl border-2 border-stone-900 bg-white p-5 sm:p-6 shadow-md">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-800">
                          Free Single-Order Check
                        </span>
                        <h2 className="text-lg font-bold text-stone-900">
                          Evaluate 1 Order Quantity
                        </h2>
                      </div>
                      <div className="flex items-center gap-2">
                        <label
                          htmlFor="box-count-input"
                          className="text-xs font-semibold text-stone-600"
                        >
                          Boxes:
                        </label>
                        <input
                          id="box-count-input"
                          type="number"
                          min="1"
                          max="200"
                          value={currentBoxCount}
                          onChange={(e) =>
                            setCurrentBoxCount(Math.max(1, Math.min(200, Number(e.target.value) || 1)))
                          }
                          className="w-20 rounded-xl border-2 border-[#9F2B2B] bg-[#FFF8F1] px-3 py-1.5 text-center text-lg font-extrabold text-stone-900 focus:outline-none"
                        />
                      </div>
                    </div>

                    {/* 4 Exact KPI Cards */}
                    <div className="mt-5 grid grid-cols-2 gap-3">
                      <div className="rounded-xl bg-stone-50 p-3.5 border border-stone-200/80">
                        <p className="text-xs font-medium text-stone-500">Order Revenue</p>
                        <p className="mt-1 text-xl font-extrabold text-stone-900">
                          {formatCents(currentEval.revenueCents)}
                        </p>
                      </div>
                      <div className="rounded-xl bg-stone-50 p-3.5 border border-stone-200/80">
                        <p className="text-xs font-medium text-stone-500">True Whole-Batch Cost</p>
                        <p className="mt-1 text-xl font-extrabold text-stone-900">
                          {formatCents(currentEval.totalCostCents)}
                        </p>
                      </div>
                      <div
                        className={`rounded-xl p-3.5 border ${
                          currentEval.meetsTargetMargin
                            ? 'border-emerald-200 bg-emerald-50'
                            : 'border-red-200 bg-red-50'
                        }`}
                      >
                        <p className="text-xs font-medium text-stone-600">Net Profit</p>
                        <p
                          className={`mt-1 text-2xl font-extrabold ${
                            currentEval.meetsTargetMargin ? 'text-emerald-800' : 'text-[#9F2B2B]'
                          }`}
                        >
                          {formatCents(currentEval.profitCents)}
                        </p>
                      </div>
                      <div
                        className={`rounded-xl p-3.5 border ${
                          currentEval.meetsTargetMargin
                            ? 'border-emerald-200 bg-emerald-50'
                            : 'border-red-200 bg-red-50'
                        }`}
                      >
                        <p className="text-xs font-medium text-stone-600">
                          Net Margin (Target {config.targetMarginPct}%)
                        </p>
                        <p
                          className={`mt-1 text-2xl font-extrabold ${
                            currentEval.meetsTargetMargin ? 'text-emerald-800' : 'text-[#9F2B2B]'
                          }`}
                        >
                          {currentEval.marginDisplay}
                        </p>
                      </div>
                    </div>

                    {/* Exact Cost Breakdown */}
                    <div className="mt-4 space-y-1.5 rounded-xl border border-stone-200 bg-stone-50/70 p-3.5 text-xs text-stone-700">
                      <div className="flex justify-between">
                        <span>Whole-Batch Ingredients ({currentEval.totalBatches} batches):</span>
                        <span className="font-semibold">
                          {formatCents(currentEval.ingredientBatchCostCents)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span>Packaging ({currentEval.boxCount} boxes):</span>
                        <span className="font-semibold">
                          {formatCents(currentEval.packagingTotalCents)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span>Fixed Order Overhead:</span>
                        <span className="font-semibold">
                          {formatCents(currentEval.fixedOrderCostCents)}
                        </span>
                      </div>
                      <div className="flex justify-between border-t border-stone-200 pt-1.5 text-amber-900">
                        <span>Absorbed Leftovers:</span>
                        <span className="font-semibold">
                          {currentEval.totalLeftoverPieces} extra {config.productType || 'pcs'}
                        </span>
                      </div>
                    </div>

                    {/* BATCH CLIFF ALERT */}
                    {(currentEval.batchJumpFromPrev || !currentEval.meetsTargetMargin) && (
                      <div className="mt-4 rounded-xl border border-red-300 bg-red-50 p-4 text-xs leading-relaxed text-red-950">
                        <div className="flex items-start gap-2">
                          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#9F2B2B]" />
                          <div>
                            <p className="font-bold text-[#9F2B2B]">
                              {currentEval.batchJumpFromPrev
                                ? `Batch Cliff Alert: Extra Full Batch Triggered (+${formatCents(
                                    currentEval.batchJumpCostDeltaCents
                                  )})`
                                : `Below Target Margin (${currentEval.marginDisplay} vs ${config.targetMarginPct}%)`}
                            </p>
                            {currentEval.profitDropFromPrev && prevEval && (
                              <p className="mt-1">
                                You earn{' '}
                                <strong>
                                  {formatCents(prevEval.profitCents - currentEval.profitCents)} LESS
                                </strong>{' '}
                                profit at {currentEval.boxCount} boxes (
                                {formatCents(currentEval.profitCents)}) than at {prevEval.boxCount}{' '}
                                boxes ({formatCents(prevEval.profitCents)})!
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    )}

                    {/* PROFIT OPPORTUNITY TEASER (Anti-bypass: no full step table leaked) */}
                    {!isUnlocked && upsideCents > 0 && (
                      <div className="mt-3 rounded-xl border border-emerald-300 bg-emerald-50 p-4 text-xs leading-relaxed text-emerald-950">
                        <div className="flex items-start gap-2">
                          <TrendingUp className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                          <div>
                            <p className="font-bold text-emerald-900">
                              Higher-Profit Quantity Found!
                            </p>
                            <p className="mt-1">
                              Adjusting order size within {rangeMin}–{rangeMax} boxes can unlock{' '}
                              <strong>+{formatCents(upsideCents)} more profit</strong> and restore
                              your {config.targetMarginPct}%+ target margin. Unlock the full Step
                              Comparison Table &amp; Printable Quote PDF below.
                            </p>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* PRO UNLOCK SECTION (OR UNLOCKED DELIVERABLES) */}
              <section className="mt-10">
                {!isUnlocked ? (
                  <div className="no-print rounded-3xl border-2 border-[#9F2B2B] bg-white p-6 sm:p-8 shadow-lg">
                    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
                      {/* Left: Value Prop + Blurred Preview */}
                      <div className="lg:col-span-7">
                        <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-900">
                          <Lock className="h-3.5 w-3.5" />
                          Founding Customer Offer · Save 50%
                        </div>
                        <h2 className="mt-3 text-2xl font-extrabold text-stone-900 sm:text-3xl">
                          Unlock the Full Batch Step Optimizer &amp; Printable PDFs
                        </h2>
                        <div className="mt-2 flex items-baseline gap-2.5">
                          <span className="text-3xl font-extrabold text-[#9F2B2B]">
                            {PAYMENT_CONFIG.foundingPriceDisplay}
                          </span>
                          <span className="text-lg font-semibold text-stone-400 line-through">
                            {PAYMENT_CONFIG.regularPriceDisplay}
                          </span>
                          <span className="text-xs font-semibold uppercase tracking-wide text-stone-600">
                            One-Time Payment · No Subscription
                          </span>
                        </div>

                        <ul className="mt-5 space-y-2.5 text-sm text-stone-700">
                          <li className="flex items-start gap-2">
                            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                            <span>
                              <strong>1. Full Box-Count Step Profit &amp; Batch-Cliff Table</strong>{' '}
                              — see every batch jump, minimum profitable box count &amp; best-margin
                              sweet spots at a glance.
                            </span>
                          </li>
                          <li className="flex items-start gap-2">
                            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                            <span>
                              <strong>2. 1-Click Client Quote Sheet PDF</strong> — send clean,
                              professional tiered pricing options so clients happily bump from 9 to
                              11 boxes.
                            </span>
                          </li>
                          <li className="flex items-start gap-2">
                            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                            <span>
                              <strong>3. 1-Click Kitchen Production Plan PDF</strong> — exact
                              batches to bake per flavor, total pieces baked, leftovers &amp;
                              packaging checklist.
                            </span>
                          </li>
                        </ul>

                        {/* Locked Blurred Visual Teaser */}
                        <div className="relative mt-5 overflow-hidden rounded-xl border border-stone-200 bg-stone-50 p-4">
                          <div className="select-none blur-[4px] opacity-60 pointer-events-none text-xs">
                            <div className="grid grid-cols-5 font-bold border-b pb-2">
                              <span>Boxes</span>
                              <span>Batches</span>
                              <span>Total Cost</span>
                              <span>Net Profit</span>
                              <span>Margin</span>
                            </div>
                            <div className="grid grid-cols-5 py-1.5">
                              <span>8 boxes</span>
                              <span>3</span>
                              <span>$50.00</span>
                              <span>$30.00</span>
                              <span>37.5%</span>
                            </div>
                            <div className="grid grid-cols-5 py-1.5 text-red-700">
                              <span>9 boxes ⚠️</span>
                              <span>6 (+3)</span>
                              <span>$69.00</span>
                              <span>$21.00</span>
                              <span>23.3%</span>
                            </div>
                            <div className="grid grid-cols-5 py-1.5 text-emerald-800 font-bold">
                              <span>11 boxes ★</span>
                              <span>6</span>
                              <span>$71.00</span>
                              <span>$39.00</span>
                              <span>35.5%</span>
                            </div>
                          </div>
                          <div className="absolute inset-0 flex items-center justify-center bg-white/30">
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-stone-900 px-3.5 py-1.5 text-xs font-semibold text-white shadow">
                              <Lock className="h-3.5 w-3.5" />
                              Unlock with Founding License Key ({PAYMENT_CONFIG.foundingPriceDisplay}
                              )
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Right: Gumroad Checkout + License Key Verification */}
                      <div className="flex flex-col justify-between rounded-2xl border border-stone-200 bg-[#FFFDF9] p-5 lg:col-span-5">
                        <div>
                          <p className="text-xs font-bold uppercase tracking-wider text-stone-500">
                            Step 1 · Get Instant License Key
                          </p>
                          <a
                            href={checkoutUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-[#9F2B2B] px-4 py-3.5 text-sm font-bold text-white shadow-sm hover:bg-[#822121]"
                          >
                            Unlock Now — {PAYMENT_CONFIG.foundingPriceDisplay} once
                            <ExternalLink className="h-4 w-4" />
                          </a>
                          <p className="mt-2 text-center text-[11px] text-stone-500">
                            Secure Gumroad checkout · Instant key via email ·{' '}
                            <a
                              href={PAYMENT_CONFIG.gumroad.productUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="underline hover:text-stone-800"
                            >
                              Product Page
                            </a>
                          </p>
                        </div>

                        <div className="my-5 border-t border-stone-200" />

                        <form onSubmit={handleVerifyLicense} className="space-y-3">
                          <label
                            htmlFor="license-key-input"
                            className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-stone-700"
                          >
                            <KeyRound className="h-3.5 w-3.5 text-[#9F2B2B]" />
                            Step 2 · Already Purchased? Paste License Key
                          </label>
                          <input
                            id="license-key-input"
                            type="text"
                            value={licenseInput}
                            onChange={(e) => setLicenseInput(e.target.value)}
                            placeholder="XXXXXXXX-XXXXXXXX-XXXXXXXX-XXXXXXXX"
                            className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2.5 font-mono text-xs focus:border-[#9F2B2B] focus:outline-none"
                          />
                          <button
                            type="submit"
                            disabled={verifying || !licenseInput.trim()}
                            className="w-full rounded-xl bg-stone-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-stone-800 disabled:opacity-50 cursor-pointer"
                          >
                            {verifying ? 'Verifying with Gumroad...' : 'Verify & Unlock Pro'}
                          </button>

                          {verifyError && (
                            <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
                              {verifyError}
                            </p>
                          )}
                          {verifySuccessMsg && (
                            <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
                              {verifySuccessMsg}
                            </p>
                          )}
                        </form>
                      </div>
                    </div>
                  </div>
                ) : (
                  /* UNLOCKED PRO WORKSPACE */
                  <div className="space-y-8">
                    {/* Unlocked Banner */}
                    <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-300 bg-emerald-50 px-5 py-3.5 text-sm text-emerald-950">
                      <div className="flex items-center gap-2">
                        <Unlock className="h-4 w-4 text-emerald-700" />
                        <span className="font-semibold">
                          Founding Pro License Active
                          {license?.email ? ` (${license.email})` : ''}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={handleClearLicense}
                        className="text-xs font-medium text-emerald-800 underline hover:text-emerald-950 cursor-pointer"
                      >
                        Switch / Clear License
                      </button>
                    </div>

                    {/* DELIVERABLE 1: FULL BOX-COUNT STEP PROFIT TABLE */}
                    <div className="no-print rounded-2xl border border-stone-200 bg-white p-5 sm:p-6 shadow-sm">
                      <div className="flex flex-wrap items-end justify-between gap-4">
                        <div>
                          <span className="text-xs font-bold uppercase tracking-wider text-[#9F2B2B]">
                            Deliverable 1 of 3
                          </span>
                          <h2 className="text-xl font-bold text-stone-900">
                            Full Box-Count Step Profit &amp; Batch-Cliff Table
                          </h2>
                          <p className="mt-0.5 text-xs text-stone-500">
                            Click any row to load that box quantity into your Client Quote &amp;
                            Kitchen Production Plan PDFs below.
                          </p>
                        </div>

                        <div className="flex items-center gap-2 text-xs">
                          <label className="font-semibold text-stone-600">Range:</label>
                          <input
                            type="number"
                            min="1"
                            max="199"
                            value={rangeMin}
                            onChange={(e) => setRangeMin(Math.max(1, Number(e.target.value) || 1))}
                            className="w-16 rounded-lg border border-stone-300 px-2 py-1 text-center font-semibold"
                          />
                          <span>to</span>
                          <input
                            type="number"
                            min={rangeMin}
                            max="200"
                            value={rangeMax}
                            onChange={(e) =>
                              setRangeMax(Math.max(rangeMin, Math.min(200, Number(e.target.value) || rangeMin)))
                            }
                            className="w-16 rounded-lg border border-stone-300 px-2 py-1 text-center font-semibold"
                          />
                          <span>boxes</span>
                        </div>
                      </div>

                      {/* Quick Highlights */}
                      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3 text-xs">
                        <div className="rounded-xl border border-stone-200 bg-stone-50 p-3">
                          <span className="text-stone-500">Min Profitable Qty (≥{config.targetMarginPct}%):</span>
                          <p className="mt-0.5 text-base font-bold text-stone-900">
                            {rangeAnalysis.minProfitableBoxCount !== null
                              ? `${rangeAnalysis.minProfitableBoxCount} boxes`
                              : 'None in range'}
                          </p>
                        </div>
                        <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3">
                          <span className="text-emerald-800">Highest Margin in Range:</span>
                          <p className="mt-0.5 text-base font-bold text-emerald-900">
                            {rangeAnalysis.bestMarginRow
                              ? `${rangeAnalysis.bestMarginRow.boxCount} boxes (${rangeAnalysis.bestMarginRow.marginDisplay})`
                              : '—'}
                          </p>
                        </div>
                        <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3">
                          <span className="text-amber-900">Highest Total Profit in Range:</span>
                          <p className="mt-0.5 text-base font-bold text-amber-950">
                            {rangeAnalysis.bestProfitRow
                              ? `${rangeAnalysis.bestProfitRow.boxCount} boxes (${formatCents(
                                  rangeAnalysis.bestProfitRow.profitCents
                                )})`
                              : '—'}
                          </p>
                        </div>
                      </div>

                      <div className="mt-4 overflow-x-auto">
                        <table className="w-full border-collapse text-left text-sm">
                          <thead>
                            <tr className="border-b border-stone-200 text-xs uppercase text-stone-500">
                              <th className="py-2.5 pr-3">Boxes</th>
                              <th className="py-2.5 px-2 text-right">Batches</th>
                              <th className="py-2.5 px-2 text-right">Leftovers</th>
                              <th className="py-2.5 px-2 text-right">Revenue</th>
                              <th className="py-2.5 px-2 text-right">Total Cost</th>
                              <th className="py-2.5 px-2 text-right">Net Profit</th>
                              <th className="py-2.5 px-2 text-right">Margin</th>
                              <th className="py-2.5 pl-2">Status / Signal</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-stone-100">
                            {rangeAnalysis.rows.map((row) => {
                              const isCurrent = row.boxCount === currentBoxCount;
                              const isMinProf =
                                row.boxCount === rangeAnalysis.minProfitableBoxCount;
                              const isBestMargin =
                                row.boxCount === rangeAnalysis.bestMarginRow?.boxCount;

                              return (
                                <tr
                                  key={row.boxCount}
                                  onClick={() => setCurrentBoxCount(row.boxCount)}
                                  className={`cursor-pointer transition-colors ${
                                    isCurrent
                                      ? 'bg-amber-50 font-semibold'
                                      : row.profitDropFromPrev
                                      ? 'bg-red-50/60 hover:bg-red-50'
                                      : 'hover:bg-stone-50'
                                  }`}
                                >
                                  <td className="py-2.5 pr-3 font-semibold text-stone-900">
                                    {row.boxCount}
                                    {isCurrent && (
                                      <span className="ml-1.5 rounded bg-stone-900 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                                        Selected
                                      </span>
                                    )}
                                  </td>
                                  <td className="py-2.5 px-2 text-right">{row.totalBatches}</td>
                                  <td className="py-2.5 px-2 text-right text-stone-600">
                                    {row.totalLeftoverPieces}
                                  </td>
                                  <td className="py-2.5 px-2 text-right">
                                    {formatCents(row.revenueCents)}
                                  </td>
                                  <td className="py-2.5 px-2 text-right">
                                    {formatCents(row.totalCostCents)}
                                  </td>
                                  <td
                                    className={`py-2.5 px-2 text-right font-bold ${
                                      row.meetsTargetMargin
                                        ? 'text-emerald-800'
                                        : 'text-[#9F2B2B]'
                                    }`}
                                  >
                                    {formatCents(row.profitCents)}
                                  </td>
                                  <td
                                    className={`py-2.5 px-2 text-right font-semibold ${
                                      row.meetsTargetMargin
                                        ? 'text-emerald-800'
                                        : 'text-[#9F2B2B]'
                                    }`}
                                  >
                                    {row.marginDisplay}
                                  </td>
                                  <td className="py-2.5 pl-2 text-xs">
                                    <div className="flex flex-wrap gap-1">
                                      {row.batchJumpFromPrev && (
                                        <span className="rounded bg-red-100 px-1.5 py-0.5 font-semibold text-[#9F2B2B]">
                                          Batch Jump (+{formatCents(row.batchJumpCostDeltaCents)})
                                        </span>
                                      )}
                                      {isMinProf && (
                                        <span className="rounded bg-blue-100 px-1.5 py-0.5 font-semibold text-blue-800">
                                          Min Profitable
                                        </span>
                                      )}
                                      {isBestMargin && (
                                        <span className="rounded bg-emerald-100 px-1.5 py-0.5 font-semibold text-emerald-800">
                                          Best Margin
                                        </span>
                                      )}
                                      {!row.batchJumpFromPrev &&
                                        !isMinProf &&
                                        !isBestMargin &&
                                        row.meetsTargetMargin && (
                                          <span className="text-emerald-700">On Target</span>
                                        )}
                                    </div>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {/* DELIVERABLES 2 & 3: PRINTABLE PDF EXPORTS */}
                    <div className="space-y-4">
                      <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
                        <div>
                          <span className="text-xs font-bold uppercase tracking-wider text-[#9F2B2B]">
                            Deliverables 2 &amp; 3
                          </span>
                          <h2 className="text-lg font-bold text-stone-900">
                            Print-Ready PDF Exports (Selected: {currentEval.boxCount} Boxes)
                          </h2>
                        </div>
                        <div className="flex flex-wrap items-center gap-2.5">
                          <button
                            type="button"
                            onClick={() => setActivePrintMode('quote')}
                            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold cursor-pointer ${
                              activePrintMode === 'quote'
                                ? 'bg-stone-900 text-white'
                                : 'border border-stone-300 bg-stone-50 text-stone-700'
                            }`}
                          >
                            <FileText className="h-3.5 w-3.5" />
                            Preview Quote Sheet
                          </button>
                          <button
                            type="button"
                            onClick={() => setActivePrintMode('kitchen')}
                            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold cursor-pointer ${
                              activePrintMode === 'kitchen'
                                ? 'bg-stone-900 text-white'
                                : 'border border-stone-300 bg-stone-50 text-stone-700'
                            }`}
                          >
                            <ChefHat className="h-3.5 w-3.5" />
                            Preview Kitchen Plan
                          </button>
                          <button
                            type="button"
                            onClick={() => handlePrintSheet('quote')}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-[#9F2B2B] px-4 py-2 text-xs font-bold text-white hover:bg-[#822121] cursor-pointer"
                          >
                            <Printer className="h-3.5 w-3.5" />
                            Print / Save Quote PDF
                          </button>
                          <button
                            type="button"
                            onClick={() => handlePrintSheet('kitchen')}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-800 cursor-pointer"
                          >
                            <Printer className="h-3.5 w-3.5" />
                            Print / Save Kitchen Plan PDF
                          </button>
                        </div>
                      </div>

                      <PrintSheets
                        config={config}
                        selectedEval={currentEval}
                        rangeAnalysis={rangeAnalysis}
                        isSimulatedExample={isSimulatedExample}
                        activePrintMode={activePrintMode}
                      />
                    </div>
                  </div>
                )}
              </section>
            </div>
          )}
      </main>

      {/* FOOTER (hidden in print) */}
      <footer className="no-print mt-12 border-t border-stone-200 bg-stone-50/70">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-6 text-xs text-stone-500">
          <p>
            © {new Date().getFullYear()} Bakery Order Profit Optimizer · Exact Integer-Cent
            Whole-Batch Costing
          </p>
          <div className="flex flex-wrap items-center gap-5 font-medium">
            <button
              type="button"
              onClick={() => navigate('/pricing')}
              className="hover:text-stone-900 cursor-pointer"
            >
              Pricing
            </button>
            <button
              type="button"
              onClick={() => navigate('/terms')}
              className="hover:text-stone-900 cursor-pointer"
            >
              Terms of Service
            </button>
            <button
              type="button"
              onClick={() => navigate('/privacy')}
              className="hover:text-stone-900 cursor-pointer"
            >
              Privacy Policy
            </button>
            <button
              type="button"
              onClick={() => navigate('/refund')}
              className="hover:text-stone-900 cursor-pointer"
            >
              Refund Policy
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;
