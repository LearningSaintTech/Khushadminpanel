import { useCallback, useEffect, useRef, useState } from "react";

const EMPTY = { items: [], page: 1, totalPages: 1, total: 0 };

/** Holds `value` back until typing stops. */
export function useSettled(value, ms = 400) {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), ms);
    return () => clearTimeout(timer);
  }, [value, ms]);
  return settled;
}

/**
 * A paged list. `fetchPage(page, limit)` must be stable (useCallback): when it changes, the list
 * starts again from page 1. A slow old answer never replaces a newer one.
 */
export function usePagedList(fetchPage) {
  const [limit, setLimit] = useState(20);
  const [list, setList] = useState(EMPTY);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const latest = useRef(0);

  const load = useCallback(
    async (page = 1) => {
      const mine = ++latest.current;
      setLoading(true);
      setError("");
      try {
        const res = await fetchPage(page, limit);
        if (mine !== latest.current) return;
        const data = res?.data ?? res;
        setList({
          items: data?.items ?? [],
          page: data?.page ?? 1,
          totalPages: data?.totalPages ?? 1,
          total: data?.total ?? 0,
        });
      } catch (err) {
        if (mine !== latest.current) return;
        setList(EMPTY);
        setError(err?.message || "Could not load the list. Try Refresh.");
      } finally {
        if (mine === latest.current) setLoading(false);
      }
    },
    [fetchPage, limit],
  );

  useEffect(() => {
    load(1);
  }, [load]);

  return { list, setList, loading, error, load, limit, setLimit };
}
