import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import * as api from "@/lib/api";
import { useSettings } from "@/context/SettingsContext";
import { useAccount } from "@/context/AccountContext";

// Loads the comparison for a delivery and exposes mutations that return the recalculated result.
export const useDelivery = (id) => {
  const { tax, mode, t } = useSettings();
  const { isLoaded, isSignedIn } = useAccount();
  const [result, setResult] = useState(null);
  const [notFound, setNotFound] = useState(false);
  const params = { tax, mode };

  // isSignedIn in deps: reload once Clerk is ready so owned deliveries are fetched with the token.
  const load = useCallback(
    () => api.getDelivery(id, { tax, mode }).then((r) => { setResult(r); setNotFound(false); }).catch(() => setNotFound(true)),
    [id, tax, mode, isSignedIn], // eslint-disable-line react-hooks/exhaustive-deps
  );

  useEffect(() => {
    if (isLoaded) load();
  }, [load, isLoaded]);

  const status = result?.delivery.status;
  useEffect(() => {
    if (status !== "processing") return undefined;
    const timer = setInterval(load, 2500);
    return () => clearInterval(timer);
  }, [status, load]);

  const run = async (promise, successMsg) => {
    try {
      setResult(await promise);
      if (successMsg) toast.success(successMsg);
    } catch (err) {
      toast.error(t(`err_${api.errorCode(err)}`));
    }
  };

  return {
    result,
    notFound,
    updateDelivery: (body, msg) => run(api.updateDelivery(id, body, params), msg),
    editItem: (itemId, body) => run(api.updateItem(id, itemId, { ...body, tax }, { mode })),
    addItem: () => run(api.addItem(id, params)),
    deleteItem: (itemId) => run(api.deleteItem(id, itemId, params)),
  };
};
