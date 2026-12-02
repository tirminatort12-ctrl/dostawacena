import { useState } from "react";
import { Link } from "react-router-dom";
import { Check, CheckCircle2, Download } from "lucide-react";
import { useSettings } from "@/context/SettingsContext";
import { useAccount } from "@/context/AccountContext";
import { download, invoicePath } from "@/lib/api";
import { date, money } from "@/lib/format";
import { CheckoutForm } from "@/components/billing/CheckoutForm";

const FEATURES = ["feat_unlimited", "feat_compare5", "feat_chart", "feat_history", "feat_invoice"];

const PlanCard = () => {
  const { t, lang } = useSettings();
  const { account } = useAccount();
  const gross = account?.price_gross ?? 199;
  return (
    <div data-testid="plan-card" className="card-surface rise p-6 sm:p-8">
      <p className="label-caps">{t("plan_name")}</p>
      <p className="mt-3 flex items-baseline gap-2">
        <span data-testid="plan-price" className="font-mono text-5xl font-bold tracking-tight">{money(gross, lang)}</span>
        <span className="text-sm text-slate-500">{t("per_month")}</span>
      </p>
      <p className="mt-1 text-xs text-slate-500">{t("price_vat_note", { net: money(gross / 1.23, lang) })}</p>
      <ul className="mt-6 space-y-3">
        {FEATURES.map((k) => (
          <li key={k} className="flex items-start gap-2.5 text-sm"><Check className="mt-0.5 h-4 w-4 shrink-0 text-green-700" /> {t(k)}</li>
        ))}
      </ul>
      <p className="mt-6 rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-700">{t("free_trial_note")}</p>
    </div>
  );
};

const Success = ({ payment }) => {
  const { t, lang } = useSettings();
  return (
    <div data-testid="payment-success" className="space-y-4 text-center">
      <CheckCircle2 className="mx-auto h-12 w-12 text-green-700" />
      <p className="text-xl font-bold">{t("pay_success")}</p>
      <p className="text-sm text-slate-600">{t("pay_success_sub", { date: date(payment.period_to, lang) })}</p>
      <div className="flex flex-wrap justify-center gap-2">
        {payment.invoice_id && (
          <button type="button" data-testid="success-download-invoice-btn" onClick={() => download(invoicePath(payment.invoice_id), "faktura.pdf")}
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 px-5 py-2.5 text-sm font-bold hover:bg-slate-50">
            <Download className="h-4 w-4" /> {t("download_invoice")}
          </button>
        )}
        <Link to="/" data-testid="success-start-btn" className="rounded-full bg-slate-900 px-5 py-2.5 text-sm font-bold text-white hover:bg-slate-800">{t("start_checking")}</Link>
      </div>
    </div>
  );
};

export default function PricingPage() {
  const { t, lang } = useSettings();
  const { account, isSignedIn } = useAccount();
  const [paid, setPaid] = useState(null);
  return (
    <div className="space-y-8">
      <div className="rise max-w-2xl">
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{t("pricing_title")}</h1>
        <p className="mt-2 text-slate-600">{t("pricing_sub")}</p>
      </div>
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
        <PlanCard />
        <section className="card-surface rise rise-1 p-6 sm:p-8">
          {!isSignedIn ? (
            <div data-testid="pricing-signed-out" className="space-y-4">
              <p className="font-bold">{t("gate_signup_title")}</p>
              <p className="text-sm text-slate-600">{t("pricing_signup_sub")}</p>
              <Link to="/sign-up" data-testid="pricing-sign-up-btn" className="inline-block rounded-full bg-slate-900 px-5 py-2.5 text-sm font-bold text-white hover:bg-slate-800">{t("sign_up")}</Link>
            </div>
          ) : paid ? (
            <Success payment={paid} />
          ) : (
            <>
              {account?.plan_active && (
                <p data-testid="pricing-active-note" className="mb-5 rounded-xl bg-green-50 px-4 py-3 text-sm font-semibold text-green-800">
                  {t("quota_plan", { date: date(account.plan_until, lang) })} {account.auto_renew ? t("auto_renew_on") : t("extend_hint")}
                </p>
              )}
              {account && <CheckoutForm onPaid={setPaid} />}
            </>
          )}
        </section>
      </div>
    </div>
  );
}
