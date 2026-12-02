import React from 'react';
import { Check, ArrowLeft, ExternalLink, ShieldCheck } from 'lucide-react';
import { PAYMENT_CONFIG, getActiveCheckoutUrl } from '../config/payments';

interface PageProps {
  onNavigate: (path: string) => void;
}

const BackButton: React.FC<PageProps> = ({ onNavigate }) => (
  <button
    type="button"
    onClick={() => onNavigate('/')}
    className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-stone-600 hover:text-stone-900 cursor-pointer"
  >
    <ArrowLeft className="h-4 w-4" />
    Back to Profit Optimizer
  </button>
);

export const PricingPage: React.FC<PageProps> = ({ onNavigate }) => {
  const checkoutUrl = getActiveCheckoutUrl();
  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <BackButton onNavigate={onNavigate} />
      <div className="text-center">
        <span className="inline-flex items-center rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-900">
          Founding Customer Offer · Limited Holiday Launch
        </span>
        <h1 className="mt-3 text-3xl font-bold tracking-tight text-stone-900 sm:text-4xl">
          Simple One-Time Pricing. No Monthly Subscription.
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-stone-600">
          Pay once, unlock the complete whole-batch step optimizer and print-ready Client Quote &amp;
          Kitchen Production PDFs for cookies, cupcakes, brownies, and holiday boxes.
        </p>
      </div>

      <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
        {/* Free Tier */}
        <div className="rounded-2xl border border-stone-200 bg-white p-7 shadow-sm">
          <h2 className="text-lg font-bold text-stone-900">Free Single-Order Check</h2>
          <p className="mt-1 text-sm text-stone-500">Great for checking one order quantity fast.</p>
          <p className="mt-5 text-4xl font-extrabold text-stone-900">$0</p>
          <p className="text-xs text-stone-500">No login required · 100% browser-local</p>
          <ul className="mt-6 space-y-3 text-sm text-stone-700">
            <li className="flex items-start gap-2">
              <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
              Exact integer-cent calculation for 1 box quantity
            </li>
            <li className="flex items-start gap-2">
              <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
              Multi-flavor whole-batch yield &amp; packaging math
            </li>
            <li className="flex items-start gap-2">
              <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
              Instant Batch Cliff Alert &amp; profit opportunity teaser
            </li>
          </ul>
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="mt-8 w-full rounded-xl border border-stone-300 bg-stone-50 px-4 py-2.5 text-sm font-semibold text-stone-800 hover:bg-stone-100 cursor-pointer"
          >
            Use Free Calculator
          </button>
        </div>

        {/* Pro Founding Tier */}
        <div className="relative rounded-2xl border-2 border-[#9F2B2B] bg-white p-7 shadow-md">
          <span className="absolute -top-3 right-5 rounded-full bg-[#9F2B2B] px-3 py-0.5 text-xs font-semibold text-white">
            50% Off Founding Offer
          </span>
          <h2 className="text-lg font-bold text-stone-900">Founding Customer Pro Unlock</h2>
          <p className="mt-1 text-sm text-stone-500">
            One-time digital license key · Instant browser unlock.
          </p>
          <div className="mt-5 flex items-baseline gap-2.5">
            <span className="text-4xl font-extrabold text-stone-900">
              {PAYMENT_CONFIG.foundingPriceDisplay}
            </span>
            <span className="text-lg font-medium text-stone-400 line-through">
              {PAYMENT_CONFIG.regularPriceDisplay}
            </span>
            <span className="text-xs font-semibold uppercase text-emerald-800">once</span>
          </div>
          <p className="text-xs text-stone-500">
            Delivered immediately via Gumroad License Key · 14-day refund guarantee
          </p>
          <ul className="mt-6 space-y-3 text-sm text-stone-700">
            <li className="flex items-start gap-2">
              <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#9F2B2B]" />
              <strong>Full Box-Count Step Profit &amp; Batch-Cliff Table</strong> (highlights every
              batch jump, minimum profitable quantity &amp; best margin)
            </li>
            <li className="flex items-start gap-2">
              <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#9F2B2B]" />
              <strong>1-Click Client Quote Sheet PDF</strong> (clean, customer-ready pricing tiers)
            </li>
            <li className="flex items-start gap-2">
              <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#9F2B2B]" />
              <strong>1-Click Kitchen Production Plan PDF</strong> (exact batches to bake, total
              baked &amp; leftovers per flavor)
            </li>
            <li className="flex items-start gap-2">
              <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#9F2B2B]" />
              Works for cookies, cupcakes, brownies &amp; custom bakery boxes year-round
            </li>
          </ul>
          <a
            href={checkoutUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-8 flex w-full items-center justify-center gap-2 rounded-xl bg-[#9F2B2B] px-4 py-3 text-sm font-semibold text-white shadow-sm hover:bg-[#822121]"
          >
            Unlock Full Toolkit — {PAYMENT_CONFIG.foundingPriceDisplay} once
            <ExternalLink className="h-4 w-4" />
          </a>
          <p className="mt-2.5 text-center text-xs text-stone-500">
            Backup product page:{' '}
            <a
              href={PAYMENT_CONFIG.gumroad.productUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="underline hover:text-stone-800"
            >
              abiwore.gumroad.com/l/pmqnws
            </a>
          </p>
        </div>
      </div>

      <div className="mt-8 flex items-center justify-center gap-2 text-xs text-stone-500">
        <ShieldCheck className="h-4 w-4 text-emerald-700" />
        <span>
          Secure checkout processed by Gumroad. Have a question? Review our{' '}
          <button
            type="button"
            onClick={() => onNavigate('/refund')}
            className="underline hover:text-stone-800 cursor-pointer"
          >
            14-Day Refund Policy
          </button>
          .
        </span>
      </div>
    </div>
  );
};

export const TermsPage: React.FC<PageProps> = ({ onNavigate }) => (
  <div className="mx-auto max-w-3xl px-4 py-10">
    <BackButton onNavigate={onNavigate} />
    <h1 className="text-3xl font-bold text-stone-900">Terms of Service</h1>
    <p className="mt-2 text-xs text-stone-500">Effective Date: December 2, 2026</p>
    <div className="mt-6 space-y-5 text-sm leading-relaxed text-stone-700">
      <section>
        <h2 className="text-base font-semibold text-stone-900">1. Digital Product &amp; License</h2>
        <p className="mt-1">
          Bakery Order Profit Optimizer provides a browser-based whole-batch costing calculator and
          printable PDF quote/production sheet toolkit. Purchasing the Founding Customer Pro Unlock
          grants a single-business, non-transferable, one-time digital license activated via a
          unique Gumroad license key.
        </p>
      </section>
      <section>
        <h2 className="text-base font-semibold text-stone-900">2. Calculation &amp; Example Disclaimer</h2>
        <p className="mt-1">
          All built-in sample scenarios (including the Christmas Cookie Box preset) are explicitly
          labeled as Simulated Examples for demonstration purposes. While our engine uses exact
          integer-cent arithmetic, you are solely responsible for verifying your own ingredient
          prices, batch yields, local sales tax, cottage food regulations, and final client quotes
          before accepting payment from customers.
        </p>
      </section>
      <section>
        <h2 className="text-base font-semibold text-stone-900">3. Acceptable Use</h2>
        <p className="mt-1">
          You may not resell, redistribute, or publicly share your personal license key. We reserve
          the right to deactivate keys associated with fraudulent chargebacks or abuse.
        </p>
      </section>
      <section>
        <h2 className="text-base font-semibold text-stone-900">4. Limitation of Liability</h2>
        <p className="mt-1">
          This tool is provided &ldquo;as is&rdquo; without warranty of any kind. Our maximum
          aggregate liability for any claim arising out of your use of this software shall not
          exceed the amount you paid for your license.
        </p>
      </section>
    </div>
  </div>
);

export const PrivacyPage: React.FC<PageProps> = ({ onNavigate }) => (
  <div className="mx-auto max-w-3xl px-4 py-10">
    <BackButton onNavigate={onNavigate} />
    <h1 className="text-3xl font-bold text-stone-900">Privacy Policy</h1>
    <p className="mt-2 text-xs text-stone-500">Effective Date: December 2, 2026</p>
    <div className="mt-6 space-y-5 text-sm leading-relaxed text-stone-700">
      <section>
        <h2 className="text-base font-semibold text-stone-900">1. Local-First Recipe &amp; Order Data</h2>
        <p className="mt-1">
          Your recipes, batch costs, client names, and order calculations run 100% locally in your
          web browser. We do not upload, store, or sell your bakery recipe data on our servers.
        </p>
      </section>
      <section>
        <h2 className="text-base font-semibold text-stone-900">2. License Verification &amp; Payments</h2>
        <p className="mt-1">
          Payments are processed securely by Gumroad (we never see or store your credit card
          details). When you enter a license key to unlock Pro features, your key is sent over HTTPS
          to our server-side verification endpoint solely to validate it with Gumroad&apos;s License
          API. Once verified, your unlock status is saved in your browser&apos;s{' '}
          <code>localStorage</code> for convenience so you do not have to re-enter it on every visit.
        </p>
      </section>
      <section>
        <h2 className="text-base font-semibold text-stone-900">3. Optional Privacy-Friendly Analytics</h2>
        <p className="mt-1">
          We may use lightweight, aggregated web analytics (such as Cloudflare Web Analytics or
          Microsoft Clarity) to understand general site traffic and improve usability. No recipe
          pricing inputs are intentionally transmitted to third-party advertisers.
        </p>
      </section>
    </div>
  </div>
);

export const RefundPage: React.FC<PageProps> = ({ onNavigate }) => (
  <div className="mx-auto max-w-3xl px-4 py-10">
    <BackButton onNavigate={onNavigate} />
    <h1 className="text-3xl font-bold text-stone-900">Refund Policy</h1>
    <p className="mt-2 text-xs text-stone-500">Effective Date: December 2, 2026</p>
    <div className="mt-6 space-y-5 text-sm leading-relaxed text-stone-700">
      <section>
        <h2 className="text-base font-semibold text-stone-900">1. One-Time Digital Delivery</h2>
        <p className="mt-1">
          The Founding Customer Pro Unlock ($4.99 one-time) is an instant digital license delivered
          immediately upon purchase through Gumroad. There are no recurring subscription charges.
        </p>
      </section>
      <section>
        <h2 className="text-base font-semibold text-stone-900">2. 14-Day No-Hassle Refund Guarantee</h2>
        <p className="mt-1">
          If the unlocked Batch Step Table, Client Quote Sheet PDF, or Kitchen Production Plan PDF
          does not work as described for your bakery workflow, simply reply to your Gumroad receipt
          email within <strong>14 days of purchase</strong> with your order number and we will issue
          a full refund.
        </p>
      </section>
      <section>
        <h2 className="text-base font-semibold text-stone-900">3. License Deactivation After Refund</h2>
        <p className="mt-1">
          Once a refund is processed through Gumroad, the associated license key is automatically
          marked refunded and will no longer validate for Pro features.
        </p>
      </section>
    </div>
  </div>
);
