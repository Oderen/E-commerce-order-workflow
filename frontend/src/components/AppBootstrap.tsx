import { useEffect, type ReactNode } from "react";
import { resolveCustomerAndApply } from "../stores/session.actions.js";
import { useCustomerStore } from "../stores/customer.store.js";

interface AppBootstrapProps {
  children: ReactNode;
}

export function AppBootstrap({ children }: AppBootstrapProps) {
  const email = useCustomerStore((state) => state.email);
  const status = useCustomerStore((state) => state.status);

  useEffect(() => {
    if (email && status !== "resolved") {
      resolveCustomerAndApply(email).catch(() => {
        // Error already captured on the customer store; nothing further to do here.
      });
    }
    // Only run once per persisted email on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return <>{children}</>;
}
