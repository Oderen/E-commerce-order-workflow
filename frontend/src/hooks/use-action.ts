import { useCallback, useRef, useState } from "react";
import { ApiError } from "../api/api-error.js";

interface ActionState<T> {
  isPending: boolean;
  error: ApiError | null;
  data: T | null;
}

export function useAction<Args extends unknown[], T>(action: (...args: Args) => Promise<T>) {
  const [state, setState] = useState<ActionState<T>>({
    isPending: false,
    error: null,
    data: null,
  });
  const isPendingRef = useRef(false);

  const run = useCallback(
    async (...args: Args): Promise<T | undefined> => {
      if (isPendingRef.current) {
        return undefined;
      }
      isPendingRef.current = true;
      setState((prev) => ({ ...prev, isPending: true, error: null }));
      try {
        const data = await action(...args);
        isPendingRef.current = false;
        setState({ isPending: false, error: null, data });
        return data;
      } catch (error) {
        isPendingRef.current = false;
        const apiError =
          error instanceof ApiError ? error : new ApiError(0, [{ message: "Unexpected error" }]);
        setState((prev) => ({ ...prev, isPending: false, error: apiError }));
        return undefined;
      }
    },
    [action],
  );

  const reset = useCallback(() => {
    setState({ isPending: false, error: null, data: null });
  }, []);

  return { run, isPending: state.isPending, error: state.error, data: state.data, reset };
}
