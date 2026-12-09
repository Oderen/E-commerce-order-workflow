import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAction } from "../hooks/use-action.js";
import { useCustomerStore } from "../stores/customer.store.js";
import { resolveCustomerAndApply } from "../stores/session.actions.js";

export function SignInPage() {
  const [email, setEmail] = useState("");
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const customer = useCustomerStore((state) => state.customer);
  const { run, isPending, error } = useAction(resolveCustomerAndApply);

  const rawNext = searchParams.get("next");
  // Basic open-redirect guard: only allow same-origin relative paths, and never loop back to
  // the sign-in page itself.
  const next =
    rawNext && /^\/(?!\/)/.test(rawNext) && !rawNext.startsWith("/sign-in") ? rawNext : "/products";

  useEffect(() => {
    if (customer) {
      navigate(next, { replace: true });
    }
    // Only check once on mount; subsequent customer changes are handled by the submit handler.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    const result = await run(email);
    if (result) {
      navigate(next, { replace: true });
    }
  }

  return (
    <div className="auth-card">
      <h1>Fena</h1>
      <p>
        {rawNext ? "Enter your email to continue to checkout." : "Enter your email to continue"}
      </p>
      <form onSubmit={handleSubmit}>
        <label htmlFor="email">Email</label>
        <input
          id="email"
          type="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
        <button type="submit" className="primary" disabled={isPending}>
          Continue
        </button>
      </form>
      {error && <p className="error-text">{error.message}</p>}
    </div>
  );
}
