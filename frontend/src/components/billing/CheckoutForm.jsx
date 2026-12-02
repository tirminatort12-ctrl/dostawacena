import { useState } from "react";
import { Building2, CreditCard, Smartphone } from "lucide-react";
import { toast } from "sonner";
import { useUser } from "@clerk/react";
import { useSettings } from "@/context/SettingsContext";
import { useAccount } from "@/context/AccountContext";
import { checkout, errorCode } from "@/lib/api";
import { money } from "@/lib/format";
import { Segmented } from "@/components/common/Segmented";

const Field = ({ label, testId, className = "", ...props }) => (
  <label className={`block ${className}`}>
    <span className="label-caps">{label}</span>
    <input data-testid={testId} {...props}
      className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none transition-colors focus:border-slate-900" />
  </label>
);

const groupCard = (v) => v.replace(/\D/g, "").slice(0, 19).replace(/(\d{4})(?=\d)/g, "$1 ");
const formatExp = (v) => v.replace(/\D/g, "").slice(0, 4).replace(/(\d{2})(?=\d)/, "$1/");

const CardFields = ({ card, setCard }) => {
  const { t } = useSettings();
  const set = (k) => (e) => setCard({ ...card, [k]: k === "number" ? groupCard(e.target.value) : k === "exp" ? formatExp(e.target.value) : e.target.value });
  return (
    <div className="grid grid-cols-2 gap-3">
      <Field className="col-span-2" label={t("card_number")} testId="card-number-input" inputMode="numeric" autoComplete="cc-number"
        placeholder="4242 4242 4242 4242" value={card.number} onChange={set("number")} />
      <Field label={t("card_exp")} testId="card-exp-input" inputMode="numeric" placeholder="MM/RR" value={card.exp} onChange={set("exp")} />
      <Field label="CVC" testId="card-cvc-input" inputMode="numeric" maxLength={4} placeholder="123" value={card.cvc}
        onChange={(e) => setCard({ ...card, cvc: e.target.value.replace(/\D/g, "") })} />
      <p className="col-span-2 text-xs text-slate-500">{t("card_note")}</p>
    </div>
  );
};

const BlikField = ({ code, setCode }) => {
  const { t } = useSettings();
  return (
    <div>
      <span className="label-caps">{t("blik_code")}</span>
      <input data-testid="blik-code-input" inputMode="numeric" maxLength={6} placeholder="000 000" value={code}
        onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
        className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-center font-mono text-2xl tracking-[0.4em] outline-none focus:border-slate-900" />
      <p className="mt-2 text-xs text-slate-500">{t("blik_note")}</p>
    </div>
  );
};

export const CompanyFields = ({ company, setCompany }) => {
  const { t } = useSettings();
  const set = (k) => (e) => setCompany({ ...company, [k]: e.target.value });
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <Field className="sm:col-span-2" label={t("company_name")} testId="company-name-input" value={company.name} onChange={set("name")} />
      <Field label="NIP" testId="company-nip-input" inputMode="numeric" value={company.nip} onChange={set("nip")} placeholder="1234567890" />
      <Field label={t("company_email")} testId="company-email-input" type="email" value={company.email} onChange={set("email")} />
      <Field className="sm:col-span-2" label={t("company_address")} testId="company-address-input" value={company.address} onChange={set("address")} />
    </div>
  );
};

const validate = (method, card, blik, wantInvoice, company) => {
  if (method === "card" && (card.number.replace(/\D/g, "").length < 13 || card.exp.length !== 5 || card.cvc.length < 3)) return "card_invalid";
  if (method === "blik" && blik.length !== 6) return "blik_invalid";
  if (wantInvoice && (!company.name.trim() || company.nip.replace(/\D/g, "").length !== 10)) return "company_invalid";
  return null;
};

// Payment form. In test mode the backend MOCK gateway answers; a real gateway plugs in behind /api/billing/checkout.
export const CheckoutForm = ({ onPaid }) => {
  const { t, lang } = useSettings();
  const { user } = useUser();
  const { account, setAccount } = useAccount();
  const [method, setMethod] = useState("card");
  const [card, setCard] = useState({ number: "", exp: "", cvc: "" });
  const [blik, setBlik] = useState("");
  const [wantInvoice, setWantInvoice] = useState(Boolean(account?.company?.nip));
  const [company, setCompany] = useState(account?.company || { name: "", nip: "", address: "", email: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const pay = async () => {
    const invalid = validate(method, card, blik, wantInvoice, company);
    if (invalid) return setError(invalid);
    setBusy(true);
    setError(null);
    try {
      const res = await checkout({
        method, email: user?.primaryEmailAddress?.emailAddress || "",
        card_number: method === "card" ? card.number : null, blik_code: method === "blik" ? blik : null,
        want_invoice: wantInvoice, company: wantInvoice ? { ...company, nip: company.nip.replace(/\D/g, "") } : null,
      });
      setAccount(res.account);
      if (res.redirect_url) window.location.href = res.redirect_url;
      else if (res.payment.status === "paid") onPaid(res.payment);
      else setError(res.payment.error || "payment_failed");
    } catch (err) {
      toast.error(t(`err_${errorCode(err)}`));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div data-testid="checkout-form" className="space-y-5">
      {account?.test_mode && (
        <div data-testid="test-mode-banner" className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
          <p className="font-bold">{t("test_mode_title")}</p>
          <p className="mt-0.5">{t("test_mode_sub")}</p>
        </div>
      )}
      <Segmented testId="pay-method" value={method} onChange={(m) => { setMethod(m); setError(null); }}
        options={[{ value: "card", label: t("pay_card") }, { value: "blik", label: "BLIK" }]} />
      <div className="flex items-center gap-2 text-sm font-semibold">
        {method === "card" ? <CreditCard className="h-4 w-4" /> : <Smartphone className="h-4 w-4" />}
        {t(method === "card" ? "pay_card_title" : "pay_blik_title")}
      </div>
      {method === "card" ? <CardFields card={card} setCard={setCard} /> : <BlikField code={blik} setCode={setBlik} />}

      <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-slate-200 p-3.5">
        <input type="checkbox" data-testid="want-invoice-checkbox" checked={wantInvoice} onChange={(e) => setWantInvoice(e.target.checked)}
          className="h-4 w-4 accent-slate-900" />
        <Building2 className="h-4 w-4 text-slate-500" />
        <span className="text-sm font-semibold">{t("want_invoice")}</span>
      </label>
      {wantInvoice && <CompanyFields company={company} setCompany={setCompany} />}

      {error && <p data-testid="checkout-error" className="rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-800">{t(`pay_err_${error}`)}</p>}
      <button type="button" data-testid="pay-submit-btn" onClick={pay} disabled={busy}
        className="w-full rounded-full bg-slate-900 px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-slate-900/10 transition-colors hover:bg-slate-800 disabled:opacity-60">
        {busy ? t("paying") : t("pay_btn", { amount: money(account?.price_gross ?? 199, lang) })}
      </button>
    </div>
  );
};
