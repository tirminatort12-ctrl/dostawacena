import "@/App.css";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Toaster } from "sonner";
import { SettingsProvider } from "@/context/SettingsContext";
import { AccountProvider } from "@/context/AccountContext";
import ClerkAuthProvider from "@/components/auth/ClerkAuthProvider";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { Header } from "@/components/layout/Header";
import UploadPage from "@/pages/UploadPage";
import ReviewPage from "@/pages/ReviewPage";
import HistoryPage from "@/pages/HistoryPage";
import PricingPage from "@/pages/PricingPage";
import AccountPage from "@/pages/AccountPage";
import { SignInPage, SignUpPage } from "@/pages/AuthPages";

function App() {
  return (
    <SettingsProvider>
      <div className="App">
        <BrowserRouter>
          <ClerkAuthProvider>
            <AccountProvider>
              <Header />
              <main className="mx-auto max-w-7xl px-4 pb-20 pt-6 sm:px-6 sm:pt-10 lg:px-8">
                <Routes>
                  <Route path="/" element={<UploadPage />} />
                  <Route path="/delivery/:id" element={<ReviewPage />} />
                  <Route path="/history" element={<RequireAuth><HistoryPage /></RequireAuth>} />
                  <Route path="/pricing" element={<PricingPage />} />
                  <Route path="/account" element={<RequireAuth><AccountPage /></RequireAuth>} />
                  <Route path="/sign-in/*" element={<SignInPage />} />
                  <Route path="/sign-up/*" element={<SignUpPage />} />
                </Routes>
              </main>
            </AccountProvider>
          </ClerkAuthProvider>
        </BrowserRouter>
        <Toaster position="bottom-center" richColors />
      </div>
    </SettingsProvider>
  );
}

export default App;
