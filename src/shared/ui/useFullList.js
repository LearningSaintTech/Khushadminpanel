import { useCallback, useEffect, useMemo, useState } from "react";

/**
 * A short list held in full, so search and filters look at every row and not only the page on screen.
 * `load` returns the rows; `match` says which rows to keep. Keep both stable (module level or useCallback).
 */
export function useFullList({ load, match, errorText = "Could not load this list" }) {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      const list = await load();
      setRows(Array.isArray(list) ? list : []);
      setError("");
    } catch (err) {
      setError((typeof err === "string" ? err : err?.response?.data?.message || err?.message) || errorText);
    } finally {
      setLoading(false);
    }
  }, [load, errorText]);

  useEffect(() => {
    reload();
  }, [reload]);

  const found = useMemo(() => rows.filter(match), [rows, match]);
  useEffect(() => setPage(1), [match]);
  const current = Math.min(page, Math.max(1, Math.ceil(found.length / limit)));

  return {
    rows,
    setRows,
    shown: found.slice((current - 1) * limit, current * limit),
    loading,
    error,
    setError,
    reload,
    pageBar: {
      page: current,
      limit,
      total: found.length,
      onPage: setPage,
      onLimit: (n) => {
        setPage(1);
        setLimit(n);
      },
      loading,
    },
  };
}

/** Every row of a paged list. `fetchPage(page, size)` returns that page's rows; 100 is the most some lists allow. */
export async function loadAllPages(fetchPage, size = 100) {
  const all = [];
  for (let page = 1; page <= 100; page += 1) {
    const rows = await fetchPage(page, size);
    if (!Array.isArray(rows)) break;
    all.push(...rows);
    if (rows.length < size) break;
  }
  return all;
}
