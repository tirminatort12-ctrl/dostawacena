import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Download } from "lucide-react";
import { toast } from "sonner";
import { useSettings } from "@/context/SettingsContext";
import { useAccount } from "@/context/AccountContext";
import { cancelRenewal, download, errorCode, invoicePath, listPayments, updateCompany } from "@/lib/api";
import { date, money } from "@/lib/format";
import { CompanyFields } from "@/components/billing/CheckoutForm";

const PlanStatus = () => {
  const { t, lang } = useSettings();
  const { account, setAccount } = useAccount();
  const cancel = async () => {
    if (!window.confirm(t("cancel_confirm"))) return;
    setAccount(await cancelRenewal());
    toast.success(t("saved"));
  };
  return (
    <section data-testid="account-plan-status" className="card-surface rise p-6">
      <p className="label-caps">{t("your_plan")}</p>
      {account.plan_active ? (
        <>
          <p className="mt-2 text-2xl font-extrabold">{t("plan_pro")}</p>
          <p className="mt-1 text-sm text-slate-600">{t("quota_plan", { date: date(account.plan_until, lang) })}</p>
          <p data-testid="auto-renew-status" className="mt-1 text-sm text-slate-600">
            {account.auto_renew ? t("auto_renew_on") : t("auto_renew_off")}
          </p>
        </>
      ) : (
        <>
          <p className="mt-2 text-2xl font-extrabold">{t("plan_free")}</p>
          <p data-testid="account-free-left" className="mt-1 text-sm text-slate-600">{t("quota_free", { n: account.free_left, total: account.free_total })}</p>
        </>
      )}
      <div className="mt-5 flex flex-wrap gap-2">
        <Link to="/pricing" data-testid="account-buy-btn" className="rounded-full bg-slate-900 px-5 py-2.5 text-sm font-bold text-white hover:bg-slate-800">
          {account.plan_active ? t("extend_plan") : t("buy_plan")}
        </Link>
        {account.auto_renew && (
          <button type="button" data-testid="cancel-renewal-btn" onClick={cancel}
            className="rounded-full border border-slate-300 px-5 py-2.5 text-sm font-bold hover:bg-slate-50">{t("cancel_renewal")}</button>
        )}
      </div>
    </section>
  );
};

const Payments = () => {
  const { t, lang } = useSettings();
  const [rows, setRows] = useState(null);
  useEffect(() => {
    listPayments().then(setRows).catch(() => setRows([]));
  }, []);
  return (
    <section data-testid="account-payments" className="card-surface rise rise-2 overflow-hidden">
      <p className="label-caps border-b border-slate-100 px-6 py-4">{t("payments_title")}</p>
      {rows && !rows.length && <p className="p-6 text-sm text-slate-500">{t("payments_empty")}</p>}
      <ul className="divide-y divide-slate-100">
        {rows?.map((p) => (
          <li key={p.id} data-testid="payment-row" className="flex flex-wrap items-center justify-between gap-3 px-6 py-3.5">
            <div>
              <p className="text-sm font-semibold">{date(p.created_at, lang)} · {p.method === "card" ? t("pay_card") : "BLIK"}{p.renewal ? ` · ${t("renewal")}` : ""}</p>
              <p className="font-mono text-xs text-slate-500">{money(p.amount_gross, lang)} · {t(`pstatus_${p.status}`)}</p>
            </div>
            {p.invoice_id && (
              <button type="button" data-testid="download-invoice-btn" onClick={() => download(invoicePath(p.invoice_id), `${p.invoice_number.replaceAll("/", "-")}.pdf`)}
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 px-3.5 py-2 text-xs font-semibold hover:bg-slate-50">
                <Download className="h-3.5 w-3.5" /> {p.invoice_number}
              </button>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
};

const CompanyData = () => {
  const { t } = useSettings();
  const { account, setAccount } = useAccount();
  const [company, setCompany] = useState(account.company);
  const save = async () => {
    try {
      setAccount(await updateCompany(company));
      toast.success(t("saved"));
    } catch (err) {
      toast.error(t(`err_${errorCode(err)}`));
    }
  };
  return (
    <section data-testid="account-company" className="card-surface rise rise-1 space-y-4 p-6">
      <div>
        <p className="label-caps">{t("invoice_data")}</p>
        <p className="mt-1 text-xs text-slate-500">{t("invoice_data_sub")}</p>
      </div>
      <CompanyFields company={company} setCompany={setCompany} />
      <button type="button" data-testid="save-company-btn" onClick={save}
        className="rounded-full bg-slate-900 px-5 py-2.5 text-sm font-bold text-white hover:bg-slate-800">{t("save")}</button>
    </section>
  );
};

export default function AccountPage() {
  const { t } = useSettings();
  const { account } = useAccount();
  if (!account) return <div className="h-64 animate-pulse rounded-xl bg-slate-100" />;
  return (
    <div className="space-y-6">
      <h1 className="rise text-3xl font-extrabold tracking-tight sm:text-4xl">{t("account_title")}</h1>
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
        <div className="space-y-6"><PlanStatus /><Payments /></div>
        <CompanyData />
      </div>
    </div>
  );
}
