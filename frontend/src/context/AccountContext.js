import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { useAuth } from "@clerk/react";
import { getAccount, setTokenGetter } from "@/lib/api";

const AccountContext = createContext(null);

// Bridges Clerk's session into API calls and keeps the account (free checks, subscription) in memory.
export const AccountProvider = ({ children }) => {
  const { isLoaded, isSignedIn, getToken } = useAuth();
  setTokenGetter(isSignedIn ? getToken : null); // set during render so child effects already send the token
  const [account, setAccount] = useState(null);

  const refresh = useCallback(() => {
    if (!isSignedIn) return setAccount(null);
    return getAccount().then(setAccount).catch(() => setAccount(null));
  }, [isSignedIn]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return (
    <AccountContext.Provider value={{ account, setAccount, refresh, isLoaded, isSignedIn: Boolean(isSignedIn) }}>
      {children}
    </AccountContext.Provider>
  );
};

export const useAccount = () => useContext(AccountContext);
