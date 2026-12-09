import { useCallback, useEffect, useRef, useState } from "react";
import { ApiError } from "../api/api-error.js";

interface AsyncResourceState<T> {
  data: T | null;
  error: ApiError | null;
  isLoading: boolean;
  isRefreshing: boolean;
}

export function useAsyncResource<T>(
  fetcher: (signal: AbortSignal) => Promise<T>,
  deps: unknown[],
): AsyncResourceState<T> & { reload: () => void } {
  const [state, setState] = useState<AsyncResourceState<T>>({
    data: null,
    error: null,
    isLoading: true,
    isRefreshing: false,
  });
  const fetcherRef = useRef(fetcher);
  useEffect(() => {
    fetcherRef.current = fetcher;
  });
  const [reloadToken, setReloadToken] = useState(0);

  const reload = useCallback(() => setReloadToken((token) => token + 1), []);

  useEffect(() => {
    const controller = new AbortController();

    setState((prev) => ({
      data: prev.data,
      error: null,
      isLoading: prev.data === null,
      isRefreshing: prev.data !== null,
    }));

    fetcherRef
      .current(controller.signal)
      .then((data) => {
        setState({ data, error: null, isLoading: false, isRefreshing: false });
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }
        const apiError =
          error instanceof ApiError ? error : new ApiError(0, [{ message: "Unexpected error" }]);
        setState((prev) => ({
          data: prev.data,
          error: apiError,
          isLoading: false,
          isRefreshing: false,
        }));
      });

    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, reloadToken]);

  return { ...state, reload };
}
