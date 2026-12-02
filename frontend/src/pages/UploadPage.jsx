import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, History, Plus, Sparkles, X } from "lucide-react";
import { toast } from "sonner";
import { useSettings } from "@/context/SettingsContext";
import { useAccount } from "@/context/AccountContext";
import { errorCode, getDelivery, loadDemo, uploadDelivery } from "@/lib/api";
import { Dropzone } from "@/components/upload/Dropzone";
import { ScanProgress } from "@/components/upload/ScanProgress";
import { RecentDeliveries } from "@/components/upload/RecentDeliveries";
import { AccessGate, QuotaNote } from "@/components/upload/AccessGate";

const MAX_PREVIOUS = 4;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const SlotLabel = ({ tag, title, hint, tone }) => (
  <div className="mb-2 flex flex-wrap items-baseline gap-x-2 gap-y-1">
    <span className={`rounded-md px-2 py-0.5 text-xs font-bold uppercase tracking-wider ${tone}`}>{tag}</span>
    <span className="font-bold">{title}</span>
    <span className="text-xs text-slate-500">{hint}</span>
  </div>
);

const PreviousSlots = ({ groups, setGroups, busy }) => {
  const { t } = useSettings();
  const setGroup = (i, files) => setGroups(groups.map((g, j) => (j === i ? files : g)));
  return (
    <div className="space-y-4">
      {groups.map((files, i) => (
        <div key={i} data-testid={`previous-delivery-slot-${i}`}>
          <div className="flex items-start justify-between gap-2">
            <SlotLabel tag={t("col_prev")} title={`${t("prev_label")} ${groups.length > 1 ? i + 1 : ""}`} hint={t("prev_hint")} tone="bg-slate-100 text-slate-600" />
            {!busy && (
              <button type="button" data-testid={`remove-previous-delivery-btn-${i}`} onClick={() => setGroups(groups.filter((_, j) => j !== i))}
                className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-900">
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
          <Dropzone tid={`previous-${i}`} compact files={files} onChange={(f) => setGroup(i, f)} disabled={busy} />
        </div>
      ))}
      {groups.length < MAX_PREVIOUS && (
        <button type="button" data-testid="add-previous-delivery-btn" onClick={() => setGroups([...groups, []])} disabled={busy}
          className="flex w-full items-center gap-3 rounded-2xl border border-dashed border-slate-300 bg-white/60 p-4 text-left transition-colors hover:border-slate-900 hover:bg-white">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-slate-100 text-slate-700"><Plus className="h-5 w-5" /></span>
          <span>
            <span className="block text-sm font-bold">{t(groups.length ? "add_prev_more" : "add_prev")} ({groups.length + 1}/{MAX_PREVIOUS + 1})</span>
            <span className="block text-xs text-slate-500">{t("add_prev_hint")}</span>
          </span>
        </button>
      )}
      {!groups.length && (
        <p className="flex items-center gap-1.5 px-1 text-xs text-slate-500"><History className="h-3.5 w-3.5" /> {t("history_auto")}</p>
      )}
    </div>
  );
};

export default function UploadPage() {
  const { t } = useSettings();
  const navigate = useNavigate();
  const { account, isSignedIn, refresh } = useAccount();
  const [files, setFiles] = useState([]);
  const [groups, setGroups] = useState([]);
  const [gate, setGate] = useState(null);
  const [step, setStep] = useState(-1);
  const busy = step >= 0;
  const filled = groups.filter((g) => g.length);

  const finish = async (id) => {
    setStep(2);
    await wait(700);
    navigate(`/delivery/${id}`);
  };

  const runScan = async () => {
    if (!isSignedIn) return setGate("signup");
    if (account && !account.can_scan) return setGate("pay");
    try {
      setStep(0);
      const created = await uploadDelivery(files, filled);
      refresh();
      setStep(1);
      for (let i = 0; i < 90; i += 1) {
        const res = await getDelivery(created.id);
        if (res.delivery.status !== "processing") break;
        await wait(2000);
      }
      refresh();
      await finish(created.id);
    } catch (err) {
      setStep(-1);
      const code = errorCode(err);
      if (code === "payment_required") return setGate("pay");
      toast.error(t(`err_${code}`));
    }
  };

  const runDemo = async () => {
    try {
      setStep(0);
      await wait(600);
      setStep(1);
      const [{ id }] = await Promise.all([loadDemo(), wait(800)]);
      await finish(id);
    } catch {
      setStep(-1);
      toast.error(t("err_generic"));
    }
  };

  return (
    <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
      <section className="space-y-6 lg:col-span-8">
        <div className="rise">
          <p className="label-caps mb-3">{t("hero_eyebrow")}</p>
          <h1 data-testid="hero-title" className="text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl lg:text-5xl">
            {t("hero_title")}
          </h1>
          <p className="mt-3 max-w-2xl text-base text-slate-600 sm:text-lg">{t("hero_sub")}</p>
        </div>
        <div className="rise rise-1">
          <SlotLabel tag={t("col_cur")} title={t("cur_label")} hint={t("cur_hint")} tone="bg-slate-900 text-white" />
          <Dropzone tid="invoice" files={files} onChange={setFiles} disabled={busy} />
        </div>
        <div className="rise rise-2"><PreviousSlots groups={groups} setGroups={setGroups} busy={busy} /></div>
        {gate && !busy && <AccessGate kind={gate} />}
        {busy ? (
          <ScanProgress step={step} />
        ) : (
          <div className="rise rise-3 space-y-2">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <button type="button" data-testid="start-scan-btn" disabled={!files.length} onClick={runScan}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-slate-900 px-7 py-3.5 text-sm font-bold text-white shadow-lg shadow-slate-900/10 transition-[background-color,transform] duration-150 hover:bg-slate-800 active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-slate-300 disabled:shadow-none">
                {filled.length ? t("start_compare_n", { n: filled.length + 1 }) : t("start_scan")} <ArrowRight className="h-4 w-4" />
              </button>
              <ol className="flex flex-wrap gap-x-5 gap-y-1 text-xs font-medium text-slate-500 sm:ml-4">
                {["how_1", "how_2", "how_3"].map((k, i) => (
                  <li key={k}><span className="font-mono text-slate-400">0{i + 1}</span> {t(k)}</li>
                ))}
              </ol>
            </div>
            <QuotaNote />
          </div>
        )}
      </section>

      <aside className="space-y-6 lg:col-span-4">
        <section className="card-surface rise rise-3 overflow-hidden">
          <div className="border-b border-slate-100 bg-slate-50/70 px-5 py-4 sm:px-6">
            <p className="flex items-center gap-2 text-sm font-bold"><Sparkles className="h-4 w-4 text-blue-600" /> {t("demo_title")}</p>
          </div>
          <div className="space-y-4 p-5 sm:p-6">
            <p className="text-sm leading-relaxed text-slate-600">{t("demo_sub")}</p>
            <button type="button" data-testid="load-demo-invoice-btn" disabled={busy} onClick={runDemo}
              className="w-full rounded-full border border-slate-300 bg-white px-5 py-3 text-sm font-bold text-slate-900 transition-colors duration-150 hover:border-slate-900 hover:bg-slate-50 disabled:opacity-50">
              {t("demo_btn")}
            </button>
          </div>
        </section>
        <div className="rise rise-4"><RecentDeliveries /></div>
      </aside>
    </div>
  );
}
