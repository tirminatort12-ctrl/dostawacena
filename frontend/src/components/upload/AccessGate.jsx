import { Link } from "react-router-dom";
import { Lock, Sparkles } from "lucide-react";
import { useSettings } from "@/context/SettingsContext";
import { useAccount } from "@/context/AccountContext";
import { date } from "@/lib/format";

// Shows how many checks are left, or why the user can't scan yet (not signed in / no subscription).
export const QuotaNote = () => {
  const { t, lang } = useSettings();
  const { account, isSignedIn } = useAccount();
  if (!isSignedIn) {
    return <p data-testid="quota-note" className="text-xs text-slate-500">{t("quota_signed_out")}</p>;
  }
  if (!account) return null;
  if (account.plan_active) {
    return <p data-testid="quota-note" className="text-xs font-semibold text-green-800">{t("quota_plan", { date: date(account.plan_until, lang) })}</p>;
  }
  return (
    <p data-testid="quota-note" className="text-xs text-slate-500">
      {t("quota_free", { n: account.free_left, total: account.free_total })}
    </p>
  );
};

export const AccessGate = ({ kind }) => {
  const { t } = useSettings();
  const signup = kind === "signup";
  return (
    <div data-testid={`access-gate-${kind}`} className="card-surface rise flex flex-col gap-4 border-slate-900 p-5 sm:flex-row sm:items-center sm:p-6">
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-slate-900 text-white">
        {signup ? <Sparkles className="h-5 w-5" /> : <Lock className="h-5 w-5" />}
      </span>
      <div className="flex-1">
        <p className="font-bold">{t(signup ? "gate_signup_title" : "gate_pay_title")}</p>
        <p className="mt-1 text-sm text-slate-600">{t(signup ? "gate_signup_sub" : "gate_pay_sub")}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        {signup ? (
          <>
            <Link to="/sign-up" data-testid="gate-sign-up-btn" className="rounded-full bg-slate-900 px-5 py-2.5 text-sm font-bold text-white hover:bg-slate-800">{t("sign_up")}</Link>
            <Link to="/sign-in" data-testid="gate-sign-in-btn" className="rounded-full border border-slate-300 px-5 py-2.5 text-sm font-bold hover:bg-slate-50">{t("sign_in")}</Link>
          </>
        ) : (
          <Link to="/pricing" data-testid="gate-buy-btn" className="rounded-full bg-slate-900 px-5 py-2.5 text-sm font-bold text-white hover:bg-slate-800">{t("buy_plan")}</Link>
        )}
      </div>
    </div>
  );
};
