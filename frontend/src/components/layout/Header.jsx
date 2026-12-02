import { Link, NavLink } from "react-router-dom";
import { CreditCard, History, ReceiptText, ScanLine, Sparkles } from "lucide-react";
import { Show, UserButton } from "@clerk/react";
import { useSettings } from "@/context/SettingsContext";
import { useAccount } from "@/context/AccountContext";
import { Segmented } from "@/components/common/Segmented";

const NavItem = ({ to, icon: Icon, label, testId }) => (
  <NavLink
    to={to}
    end
    data-testid={testId}
    className={({ isActive }) =>
      `inline-flex items-center gap-2 rounded-full px-3 py-2 text-sm font-semibold transition-colors duration-150 ${
        isActive ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
      }`
    }
  >
    <Icon className="h-4 w-4" strokeWidth={2} />
    <span className="hidden md:inline">{label}</span>
  </NavLink>
);

const PlanPill = () => {
  const { t } = useSettings();
  const { account } = useAccount();
  if (!account) return null;
  return (
    <Link to="/account" data-testid="header-plan-pill"
      className={`hidden items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold sm:inline-flex ${
        account.plan_active ? "bg-green-50 text-green-800" : "bg-amber-50 text-amber-800"
      }`}>
      <Sparkles className="h-3.5 w-3.5" />
      {account.plan_active ? t("plan_pro") : t("free_left_short", { n: account.free_left, total: account.free_total })}
    </Link>
  );
};

export const Header = () => {
  const { lang, setLang, t } = useSettings();
  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-4 sm:px-6 lg:px-8">
        <NavLink to="/" data-testid="brand-logo" className="flex items-center gap-2.5">
          <span className="grid h-9 w-9 place-items-center rounded-lg bg-slate-900 text-white">
            <ReceiptText className="h-5 w-5" strokeWidth={2} />
          </span>
          <span className="hidden leading-tight sm:block">
            <span className="block text-[15px] font-extrabold tracking-tight">DostawaCena</span>
            <span className="block text-[11px] font-medium text-slate-500">{t("brand_tag")}</span>
          </span>
        </NavLink>
        <nav className="flex items-center gap-1">
          <NavItem to="/" icon={ScanLine} label={t("nav_check")} testId="nav-check" />
          <NavItem to="/history" icon={History} label={t("nav_history")} testId="nav-history" />
          <NavItem to="/pricing" icon={CreditCard} label={t("nav_pricing")} testId="nav-pricing" />
        </nav>
        <div className="flex items-center gap-2">
          <Segmented testId="lang-switch" size="sm" value={lang} onChange={setLang}
            options={[{ value: "pl", label: "PL" }, { value: "ru", label: "RU" }]} />
          <Show when="signed-out">
            <Link to="/sign-in" data-testid="header-sign-in-btn"
              className="rounded-full bg-slate-900 px-3.5 py-2 text-xs font-bold text-white transition-colors hover:bg-slate-800 sm:text-sm">
              {t("sign_in")}
            </Link>
          </Show>
          <Show when="signed-in">
            <PlanPill />
            <span data-testid="header-user-menu"><UserButton /></span>
          </Show>
        </div>
      </div>
    </header>
  );
};
