import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChefHat,
  ExternalLink,
  Eye,
  FileText,
  KeyRound,
  Lock,
  Plus,
  Printer,
  Sparkles,
  Trash2,
  TrendingUp,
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

  // Print sheet state (for Pro active users)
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
      setVerifySuccessMsg('License verified. Full step table and PDF printouts are now active.');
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
  const isProActive = Boolean(license);

  // Teaser profit upside for free users without revealing the whole table
  const bestInWindow = rangeAnalysis.nextBetterAfterCurrent || rangeAnalysis.bestProfitRow;
  const upsideCents =
    bestInWindow && bestInWindow.profitCents > currentEval.profitCents
      ? bestInWindow.profitCents - currentEval.profitCents
      : 0;

  return (
    <div className="min-h-screen flex flex-col bg-[#FFFDF9] text-[#2C1810] overflow-x-hidden">
      {/* TOP NAVIGATION (hidden in print) */}
      <header className="no-print sticky top-0 z-30 border-b border-stone-200/80 bg-[#FFFDF9]/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-3">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="flex items-center gap-2.5 text-left cursor-pointer min-w-0"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#9F2B2B] text-white shadow-sm">
              <ChefHat className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="truncate text-sm font-bold leading-tight text-stone-900">
                Bakery Order Profit Optimizer
              </div>
              <div className="truncate text-[11px] font-medium text-stone-500">
                Whole-Batch Costing · Cookies, Cupcakes &amp; Brownies
              </div>
            </div>
          </button>

          <nav className="flex shrink-0 items-center gap-3 sm:gap-4 text-sm font-medium text-stone-600">
            <button
              type="button"
              onClick={() => navigate('/')}
              className={`hover:text-stone-900 cursor-pointer ${
                route === '/' ? 'font-semibold text-[#9F2B2B]' : ''
              }`}
            >
              Calculator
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
            {isProActive ? (
              <span className="hidden sm:inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-800">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Full Version Active
              </span>
            ) : (
              <a
                href={checkoutUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="hidden sm:inline-flex items-center gap-1.5 rounded-lg bg-[#9F2B2B] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#822121]"
              >
                Full version ({PAYMENT_CONFIG.foundingPriceDisplay})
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
            <div className="mx-auto max-w-6xl px-4 py-6 sm:py-10">
              {/* HERO SECTION (hidden when printing) */}
              <section className="no-print mb-8 rounded-3xl border border-stone-200/90 bg-gradient-to-br from-[#FFF8F1] via-white to-[#FDF3EE] p-5 sm:p-8 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#9F2B2B]/10 px-3 py-1 text-xs font-semibold text-[#9F2B2B]">
                    <Sparkles className="h-3.5 w-3.5" />
                    Christmas Cookie Box Profit Calculator
                  </span>
                  <span className="text-xs font-medium text-stone-500">
                    Works for cookies, cupcakes, brownies, or any whole-batch order
                  </span>
                </div>

                <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-stone-900 sm:text-4xl">
                  More orders, <span className="text-[#9F2B2B]">less profit?</span>
                </h1>
                <p className="mt-3 max-w-3xl text-sm sm:text-base text-stone-600 leading-relaxed">
                  When you bake in whole batches, adding one extra Christmas cookie box can force
                  you back to the mixer for a whole new batch. Whether you&apos;re pricing mixed
                  boxes, by the dozen, or holiday market batches, check what an order really costs
                  before you quote it, and pick the box count that keeps extra batches from eating
                  into your profit.
                </p>

                <div className="mt-5 flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3">
                  <button
                    type="button"
                    onClick={loadSimulatedChristmasExample}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-stone-900 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-stone-800 cursor-pointer"
                  >
                    <Sparkles className="h-4 w-4 text-amber-300 shrink-0" />
                    Load 9 to 12 Christmas Box Example (Simulated)
                  </button>
                  <button
                    type="button"
                    onClick={resetBlankOrder}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-stone-300 bg-white px-4 py-2.5 text-sm font-medium text-stone-700 hover:bg-stone-50 cursor-pointer"
                  >
                    Start Custom Bakery Order
                  </button>
                </div>

                {isSimulatedExample && (
                  <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-xs leading-relaxed text-amber-950">
                    <span className="font-bold uppercase tracking-wide text-amber-900">
                      Simulated Example ($10/box, 35% margin goal):
                    </span>{' '}
                    8 boxes cost $50 and leave $30.00 in profit (37.5%). Adding just one more box
                    pushes a flavor into a second batch, so 9 boxes cost $69 and drop your profit to
                    $21.00 (23.3%). At 11 boxes, you&apos;re using cookies you already baked and
                    make $39.00 (35.5%), which is $18.00 more than 9 boxes.
                  </div>
                )}
              </section>

              {/* MAIN CALCULATOR GRID (hidden when printing) */}
              <div className="no-print grid grid-cols-1 gap-6 lg:grid-cols-12">
                {/* LEFT COLUMN: ORDER INPUTS */}
                <div className="space-y-6 lg:col-span-7">
                  {/* Order & Pricing Basics */}
                  <div className="rounded-2xl border border-stone-200 bg-white p-4 sm:p-6 shadow-sm">
                    <h2 className="text-base font-bold text-stone-900">
                      1. Order &amp; Pricing Details
                    </h2>
                    <p className="mt-1 text-xs leading-relaxed text-stone-500">
                      How the math works: every flavor is counted in whole batches, based on the
                      sellable pieces you actually get per batch. This order carries the full cost
                      of every batch you bake, including any leftovers. Everything runs in your
                      browser, and your recipes aren&apos;t uploaded anywhere.
                    </p>

                    <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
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

                    <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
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
                          className="mt-1 w-full rounded-lg border border-stone-300 px-2.5 py-2 text-sm font-semibold focus:border-[#9F2B2B] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-stone-700">
                          Margin Goal (%)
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
                          className="mt-1 w-full rounded-lg border border-stone-300 px-2.5 py-2 text-sm font-semibold focus:border-[#9F2B2B] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-stone-700">
                          Box &amp; Ribbon ($)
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
                          className="mt-1 w-full rounded-lg border border-stone-300 px-2.5 py-2 text-sm focus:border-[#9F2B2B] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-stone-700">
                          Fixed Prep ($)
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
                          className="mt-1 w-full rounded-lg border border-stone-300 px-2.5 py-2 text-sm focus:border-[#9F2B2B] focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Multi-Flavor Batch Specs */}
                  <div className="rounded-2xl border border-stone-200 bg-white p-4 sm:p-6 shadow-sm">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <h2 className="text-base font-bold text-stone-900">
                          2. Whole-Batch Recipe List
                        </h2>
                        <p className="mt-0.5 text-xs text-stone-500">
                          Each flavor bakes in whole batches: Batches = ceil(Boxes x Pcs/Box /
                          Yield).
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={addFlavor}
                        className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-stone-300 bg-stone-50 px-2.5 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-100 cursor-pointer"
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
                              className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-2 py-1.5 text-sm"
                            />
                          </div>
                          <div className="col-span-4 sm:col-span-3">
                            <label className="block text-[11px] font-semibold text-stone-600">
                              Batch Yield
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
                              className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-2 py-1.5 text-sm"
                            />
                          </div>
                          <div className="col-span-3 sm:col-span-2">
                            <label className="block text-[11px] font-semibold text-stone-600">
                              Batch ($)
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
                              className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-2 py-1.5 text-sm"
                            />
                          </div>
                          <div className="col-span-1 flex justify-end">
                            <button
                              type="button"
                              onClick={() => removeFlavor(flavor.id)}
                              disabled={config.flavors.length <= 1}
                              title="Remove flavor"
                              className="rounded-lg p-1.5 text-stone-400 hover:bg-stone-200 hover:text-stone-700 disabled:opacity-30 cursor-pointer"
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
                  <div className="rounded-2xl border-2 border-stone-900 bg-white p-4 sm:p-6 shadow-md">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-800">
                          Free · No Account Needed
                        </span>
                        <h2 className="text-lg font-bold text-stone-900">
                          Check 1 Box Count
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
                            setCurrentBoxCount(
                              Math.max(1, Math.min(200, Number(e.target.value) || 1))
                            )
                          }
                          className="w-20 rounded-xl border-2 border-[#9F2B2B] bg-[#FFF8F1] px-3 py-1.5 text-center text-lg font-extrabold text-stone-900 focus:outline-none"
                        />
                      </div>
                    </div>

                    {/* 4 Exact KPI Cards */}
                    <div className="mt-5 grid grid-cols-2 gap-3">
                      <div className="rounded-xl bg-stone-50 p-3.5 border border-stone-200/80">
                        <p className="text-xs font-medium text-stone-500">Order Sales</p>
                        <p className="mt-1 text-xl font-extrabold text-stone-900">
                          {formatCents(currentEval.revenueCents)}
                        </p>
                      </div>
                      <div className="rounded-xl bg-stone-50 p-3.5 border border-stone-200/80">
                        <p className="text-xs font-medium text-stone-500">Whole-Batch Cost</p>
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
                          Margin (Goal {config.targetMarginPct}%)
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
                        <span>Fixed Prep / Overhead:</span>
                        <span className="font-semibold">
                          {formatCents(currentEval.fixedOrderCostCents)}
                        </span>
                      </div>
                      <div className="flex justify-between border-t border-stone-200 pt-1.5 text-amber-900">
                        <span>Leftover Pieces (cost included):</span>
                        <span className="font-semibold">
                          {currentEval.totalLeftoverPieces} extra {config.productType || 'pcs'}
                        </span>
                      </div>
                    </div>

                    {/* BATCH CLIFF HEADS UP */}
                    {(currentEval.batchJumpFromPrev || !currentEval.meetsTargetMargin) && (
                      <div className="mt-4 rounded-xl border border-red-300 bg-red-50 p-4 text-xs leading-relaxed text-red-950">
                        <div className="flex items-start gap-2">
                          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#9F2B2B]" />
                          <div>
                            <p className="font-bold text-[#9F2B2B]">
                              {currentEval.batchJumpFromPrev
                                ? `Heads up: extra full batch triggered (+${formatCents(
                                    currentEval.batchJumpCostDeltaCents
                                  )})`
                                : `Below your ${config.targetMarginPct}% margin goal (${currentEval.marginDisplay})`}
                            </p>
                            {currentEval.profitDropFromPrev && prevEval && (
                              <p className="mt-1">
                                At {currentEval.boxCount} boxes (
                                {formatCents(currentEval.profitCents)}), you make{' '}
                                <strong>
                                  {formatCents(prevEval.profitCents - currentEval.profitCents)} less
                                </strong>{' '}
                                than at {prevEval.boxCount} boxes (
                                {formatCents(prevEval.profitCents)}).
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    )}

                    {/* PROFIT OPPORTUNITY TEASER */}
                    {!isProActive && upsideCents > 0 && (
                      <div className="mt-3 rounded-xl border border-emerald-300 bg-emerald-50 p-4 text-xs leading-relaxed text-emerald-950">
                        <div className="flex items-start gap-2">
                          <TrendingUp className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                          <div>
                            <p className="font-bold text-emerald-900">
                              Better box count available in your range
                            </p>
                            <p className="mt-1">
                              Within {rangeMin} to {rangeMax} boxes, adjusting the quantity can add{' '}
                              <strong>+{formatCents(upsideCents)} more profit</strong> and get back
                              above your {config.targetMarginPct}% goal. See the full step table and
                              printable PDFs below.
                            </p>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* SAMPLE PDF PREVIEW SECTION (Visible before paying to boost conversion) */}
              {!isProActive && (
                <section className="no-print mt-10">
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-stone-500">
                        <Eye className="h-3.5 w-3.5 text-[#9F2B2B]" />
                        Sample Preview · What You Get for {PAYMENT_CONFIG.foundingPriceDisplay}
                      </span>
                      <h2 className="mt-1 text-xl font-bold text-stone-900">
                        See the two printable PDFs before you buy
                      </h2>
                    </div>
                    <span className="text-xs text-stone-500">
                      Simulated example shown · Prints clean via your browser
                    </span>
                  </div>

                  <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                    {/* Sample 1: Client Quote Sheet Miniature */}
                    <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
                      <div className="flex items-center justify-between border-b border-stone-100 pb-3">
                        <div className="flex items-center gap-2">
                          <FileText className="h-4 w-4 text-[#9F2B2B]" />
                          <span className="text-xs font-bold uppercase tracking-wide text-stone-800">
                            Sample 1: Client Quote PDF
                          </span>
                        </div>
                        <span className="rounded bg-stone-100 px-2 py-0.5 text-[10px] font-semibold text-stone-600">
                          Ready to send
                        </span>
                      </div>
                      <div className="mt-3 rounded-xl border border-stone-200 bg-[#FFFEFC] p-4 text-[11px] leading-relaxed text-stone-700">
                        <div className="flex justify-between border-b border-stone-200 pb-2">
                          <div>
                            <p className="font-bold text-stone-900">Warm Hearth Cottage Bakery</p>
                            <p className="text-[10px] text-stone-500">
                              Christmas Cookie Box Assortment (12 / box)
                            </p>
                          </div>
                          <div className="text-right text-[10px] text-stone-500">
                            <p>Pickup: 2026-12-18</p>
                            <p>Simulated Sample</p>
                          </div>
                        </div>
                        <div className="mt-2.5 space-y-1">
                          <div className="grid grid-cols-4 font-semibold text-[10px] text-stone-500 border-b border-stone-100 pb-1">
                            <span>Option</span>
                            <span>Boxes</span>
                            <span>Price/Box</span>
                            <span className="text-right">Total</span>
                          </div>
                          <div className="grid grid-cols-4 py-0.5">
                            <span>Selected</span>
                            <span>9 boxes</span>
                            <span>$10.00</span>
                            <span className="text-right font-semibold">$90.00</span>
                          </div>
                          <div className="grid grid-cols-4 rounded bg-emerald-50 px-1 py-0.5 font-semibold text-emerald-900">
                            <span>Recommended</span>
                            <span>11 boxes</span>
                            <span>$10.00</span>
                            <span className="text-right">$110.00</span>
                          </div>
                        </div>
                        <p className="mt-2.5 border-t border-stone-100 pt-2 text-[10px] text-stone-500">
                          Includes box flavor list, deposit terms, and allergen note.
                        </p>
                      </div>
                    </div>

                    {/* Sample 2: Kitchen Production Plan Miniature */}
                    <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
                      <div className="flex items-center justify-between border-b border-stone-100 pb-3">
                        <div className="flex items-center gap-2">
                          <ChefHat className="h-4 w-4 text-emerald-700" />
                          <span className="text-xs font-bold uppercase tracking-wide text-stone-800">
                            Sample 2: Kitchen Production Plan PDF
                          </span>
                        </div>
                        <span className="rounded bg-stone-100 px-2 py-0.5 text-[10px] font-semibold text-stone-600">
                          Prep sheet
                        </span>
                      </div>
                      <div className="mt-3 rounded-xl border border-stone-200 bg-[#FFFEFC] p-4 text-[11px] leading-relaxed text-stone-700">
                        <div className="flex justify-between border-b border-stone-200 pb-2">
                          <div>
                            <p className="font-bold text-stone-900">
                              Kitchen Bake List (11 Boxes · 6 Batches)
                            </p>
                            <p className="text-[10px] text-stone-500">
                              Exact whole batches to mix and leftovers per flavor
                            </p>
                          </div>
                        </div>
                        <div className="mt-2.5 space-y-1">
                          <div className="grid grid-cols-4 font-semibold text-[10px] text-stone-500 border-b border-stone-100 pb-1">
                            <span>Flavor</span>
                            <span className="text-right">Needed</span>
                            <span className="text-right">Batches</span>
                            <span className="text-right">Leftover</span>
                          </div>
                          <div className="grid grid-cols-4 py-0.5">
                            <span className="truncate">Gingerbread Men</span>
                            <span className="text-right">44</span>
                            <span className="text-right font-bold text-[#9F2B2B]">2</span>
                            <span className="text-right text-amber-800">20</span>
                          </div>
                          <div className="grid grid-cols-4 py-0.5">
                            <span className="truncate">Sugar Cookies</span>
                            <span className="text-right">44</span>
                            <span className="text-right font-bold text-[#9F2B2B]">2</span>
                            <span className="text-right text-amber-800">20</span>
                          </div>
                          <div className="grid grid-cols-4 py-0.5">
                            <span className="truncate">Peppermint Crinkle</span>
                            <span className="text-right">44</span>
                            <span className="text-right font-bold text-[#9F2B2B]">2</span>
                            <span className="text-right text-amber-800">20</span>
                          </div>
                        </div>
                        <p className="mt-2.5 border-t border-stone-100 pt-2 text-[10px] text-stone-500">
                          Includes packaging count, fixed overhead, and internal profit summary.
                        </p>
                      </div>
                    </div>
                  </div>
                </section>
              )}

              {/* FULL VERSION SECTION (OR ACTIVE WORKSPACE) */}
              <section className="mt-8">
                {!isProActive ? (
                  <div className="no-print rounded-3xl border-2 border-[#9F2B2B] bg-white p-5 sm:p-8 shadow-lg">
                    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
                      {/* Left: Free vs Full Version Copy */}
                      <div className="lg:col-span-7">
                        <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-900">
                          <Lock className="h-3.5 w-3.5" />
                          Early One-Time Price · No Monthly Subscription
                        </div>
                        <h2 className="mt-3 text-2xl font-extrabold text-stone-900 sm:text-3xl">
                          Get the full version ({PAYMENT_CONFIG.foundingPriceDisplay} once)
                        </h2>
                        <div className="mt-2 flex flex-wrap items-baseline gap-2.5">
                          <span className="text-3xl font-extrabold text-[#9F2B2B]">
                            {PAYMENT_CONFIG.foundingPriceDisplay}
                          </span>
                          <span className="text-lg font-semibold text-stone-400 line-through">
                            {PAYMENT_CONFIG.regularPriceDisplay}
                          </span>
                          <span className="text-xs font-medium text-stone-600">
                            one-time early price on Gumroad (will go up to{' '}
                            {PAYMENT_CONFIG.regularPriceDisplay} later)
                          </span>
                        </div>

                        <ul className="mt-5 space-y-2.5 text-sm text-stone-700">
                          <li className="flex items-start gap-2">
                            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                            <span>
                              <strong>1. Full Box-Count Comparison Table:</strong> compare a whole
                              range of box counts side by side (like 1 to 16 boxes) so you can spot
                              the smallest order worth taking.
                            </span>
                          </li>
                          <li className="flex items-start gap-2">
                            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                            <span>
                              <strong>2. Printable Client Quote PDF:</strong> print or save a clean
                              quote sheet with a couple of box quantity options for your buyer.
                            </span>
                          </li>
                          <li className="flex items-start gap-2">
                            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                            <span>
                              <strong>3. Printable Kitchen Production Plan PDF:</strong> exact
                              batches to bake and leftover count for each flavor.
                            </span>
                          </li>
                        </ul>

                        {/* Locked Blurred Visual Teaser */}
                        <div className="relative mt-5 overflow-hidden rounded-xl border border-stone-200 bg-stone-50 p-4">
                          <div className="select-none blur-[4px] opacity-60 pointer-events-none text-xs">
                            <div className="grid grid-cols-5 font-bold border-b pb-2">
                              <span>Boxes</span>
                              <span>Batches</span>
                              <span>Cost</span>
                              <span>Profit</span>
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
                              <span>9 boxes</span>
                              <span>6 (+3)</span>
                              <span>$69.00</span>
                              <span>$21.00</span>
                              <span>23.3%</span>
                            </div>
                            <div className="grid grid-cols-5 py-1.5 text-emerald-800 font-bold">
                              <span>11 boxes</span>
                              <span>6</span>
                              <span>$71.00</span>
                              <span>$39.00</span>
                              <span>35.5%</span>
                            </div>
                          </div>
                          <div className="absolute inset-0 flex items-center justify-center bg-white/30 px-2 text-center">
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-stone-900 px-3.5 py-1.5 text-xs font-semibold text-white shadow">
                              <Lock className="h-3.5 w-3.5 shrink-0" />
                              Paste your Gumroad key to turn on the full table
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Right: Gumroad Checkout + License Key Verification */}
                      <div className="flex flex-col justify-between rounded-2xl border border-stone-200 bg-[#FFFDF9] p-4 sm:p-5 lg:col-span-5">
                        <div>
                          <p className="text-xs font-bold uppercase tracking-wider text-stone-500">
                            Step 1 · Buy Once on Gumroad
                          </p>
                          <a
                            href={checkoutUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-[#9F2B2B] px-4 py-3.5 text-sm font-bold text-white shadow-sm hover:bg-[#822121]"
                          >
                            Get the full version ({PAYMENT_CONFIG.foundingPriceDisplay} once)
                            <ExternalLink className="h-4 w-4 shrink-0" />
                          </a>
                          <p className="mt-2 text-center text-[11px] text-stone-500">
                            Gumroad emails your license key right away ·{' '}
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
                            <KeyRound className="h-3.5 w-3.5 text-[#9F2B2B] shrink-0" />
                            Step 2 · Already Bought? Paste Your Key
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
                            {verifying ? 'Verifying with Gumroad...' : 'Verify License Key'}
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
                  /* ACTIVE FULL VERSION WORKSPACE */
                  <div className="space-y-8">
                    {/* Active Banner */}
                    <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-300 bg-emerald-50 px-5 py-3.5 text-sm text-emerald-950">
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="h-4 w-4 text-emerald-700" />
                        <span className="font-semibold">
                          Full Version License Active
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
                    <div
                      id="step-profit-table-card"
                      className="no-print rounded-2xl border border-stone-200 bg-white p-4 sm:p-6 shadow-sm"
                    >
                      <div className="flex flex-wrap items-end justify-between gap-4">
                        <div>
                          <span className="text-xs font-bold uppercase tracking-wider text-[#9F2B2B]">
                            Deliverable 1 of 3
                          </span>
                          <h2 className="text-xl font-bold text-stone-900">
                            Box-Count Step Profit &amp; Batch-Jump Table
                          </h2>
                          <p className="mt-0.5 text-xs text-stone-500">
                            Click any row to load that box count into your Client Quote and Kitchen
                            Production Plan PDFs below.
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
                              setRangeMax(
                                Math.max(rangeMin, Math.min(200, Number(e.target.value) || rangeMin))
                              )
                            }
                            className="w-16 rounded-lg border border-stone-300 px-2 py-1 text-center font-semibold"
                          />
                          <span>boxes</span>
                        </div>
                      </div>

                      {/* Quick Highlights */}
                      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3 text-xs">
                        <div className="rounded-xl border border-stone-200 bg-stone-50 p-3">
                          <span className="text-stone-500">
                            Smallest Qty Hitting {config.targetMarginPct}%+:
                          </span>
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
                              : 'None'}
                          </p>
                        </div>
                        <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3">
                          <span className="text-amber-900">Highest Total Profit in Range:</span>
                          <p className="mt-0.5 text-base font-bold text-amber-950">
                            {rangeAnalysis.bestProfitRow
                              ? `${rangeAnalysis.bestProfitRow.boxCount} boxes (${formatCents(
                                  rangeAnalysis.bestProfitRow.profitCents
                                )})`
                              : 'None'}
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
                              <th className="py-2.5 px-2 text-right">Sales</th>
                              <th className="py-2.5 px-2 text-right">Total Cost</th>
                              <th className="py-2.5 px-2 text-right">Net Profit</th>
                              <th className="py-2.5 px-2 text-right">Margin</th>
                              <th className="py-2.5 pl-2">Status</th>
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
                                  <td className="py-2.5 pr-3 font-semibold text-stone-900 whitespace-nowrap">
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
                      <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-white p-4 sm:p-5 shadow-sm">
                        <div>
                          <span className="text-xs font-bold uppercase tracking-wider text-[#9F2B2B]">
                            Deliverables 2 &amp; 3
                          </span>
                          <h2 className="text-lg font-bold text-stone-900">
                            Print-Ready PDF Exports (Selected: {currentEval.boxCount} Boxes)
                          </h2>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setActivePrintMode('quote')}
                            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold cursor-pointer ${
                              activePrintMode === 'quote'
                                ? 'bg-stone-900 text-white'
                                : 'border border-stone-300 bg-stone-50 text-stone-700'
                            }`}
                          >
                            <FileText className="h-3.5 w-3.5" />
                            Preview Quote
                          </button>
                          <button
                            type="button"
                            onClick={() => setActivePrintMode('kitchen')}
                            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold cursor-pointer ${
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
                            className="inline-flex items-center gap-1.5 rounded-xl bg-[#9F2B2B] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#822121] cursor-pointer"
                          >
                            <Printer className="h-3.5 w-3.5" />
                            Print / Save Quote PDF
                          </button>
                          <button
                            type="button"
                            onClick={() => handlePrintSheet('kitchen')}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-800 cursor-pointer"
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

              {/* FAQ SECTION (hidden when printing) */}
              <section className="no-print mt-12 rounded-2xl border border-stone-200 bg-white p-5 sm:p-7 shadow-sm">
                <h2 className="text-xl font-bold text-stone-900">Common Questions</h2>
                <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2 text-sm leading-relaxed text-stone-600">
                  <div>
                    <h3 className="font-bold text-stone-900">
                      Why would one extra box make me less money?
                    </h3>
                    <p className="mt-1">
                      If one batch gives you 24 cookies and you put 3 in each box, 8 boxes use that
                      whole batch cleanly. Box 9 forces you to mix and bake a second full batch,
                      even though you only need 3 more cookies. You pay for that whole extra batch
                      up front.
                    </p>
                  </div>
                  <div>
                    <h3 className="font-bold text-stone-900">
                      Does this only work for Christmas cookie boxes?
                    </h3>
                    <p className="mt-1">
                      No. Christmas cookie boxes are just the default example. You can type in
                      cupcakes, brownies, macarons, or any mixed box you bake in whole batches.
                    </p>
                  </div>
                  <div>
                    <h3 className="font-bold text-stone-900">
                      What if none of the box counts hit my margin at the customer&apos;s budget?
                    </h3>
                    <p className="mt-1">
                      You&apos;ll see that right away. From there, you can raise the price per box,
                      swap out a pricey flavor, or set a higher minimum order before you say yes.
                    </p>
                  </div>
                  <div>
                    <h3 className="font-bold text-stone-900">
                      How do I turn on the paid version after buying?
                    </h3>
                    <p className="mt-1">
                      Gumroad emails you a license key right after checkout. Paste it into the box
                      on this page and click verify. Your browser remembers it so you don&apos;t
                      have to paste it again next time.
                    </p>
                  </div>
                </div>
              </section>
            </div>
          )}
      </main>

      {/* FOOTER (hidden in print) */}
      <footer className="no-print mt-12 border-t border-stone-200 bg-stone-50/70">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-6 text-xs text-stone-500">
          <p>
            © {new Date().getFullYear()} Bakery Order Profit Optimizer · Whole-Batch Costing in
            Exact Cents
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
