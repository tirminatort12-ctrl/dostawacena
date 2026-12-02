import { Navigate } from "react-router-dom";
import { useAccount } from "@/context/AccountContext";

export const RequireAuth = ({ children }) => {
  const { isLoaded, isSignedIn } = useAccount();
  if (!isLoaded) return <div className="h-64 animate-pulse rounded-xl bg-slate-100" />;
  return isSignedIn ? children : <Navigate to="/sign-in" replace />;
};
