import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import { useAdminPanelBasePath } from "../../../../shared/context/AdminPanelBasePathContext";
import { getAdminCommunityUser } from "./communityApi";
import { apiMessage, unwrapCommunityData } from "./communityShared";

/** Builds a link inside the panel the person is in (admin, subadmin, …). */
export function usePanelPath() {
  const basePath = useAdminPanelBasePath();
  return (to) => `${basePath}/${String(to || "").replace(/^\/+/, "")}`.replace(/\/+/g, "/");
}

/** Filters, page and open record kept in the address, so Back and shared links work. */
export function useUrlFilters() {
  const [params, setParams] = useSearchParams();
  const get = (key) => params.get(key) || "";
  const write = (values, keepPage) => {
    const next = new URLSearchParams(params);
    Object.entries(values).forEach(([key, value]) => {
      if (value) next.set(key, String(value));
      else next.delete(key);
    });
    if (!keepPage) next.delete("page");
    setParams(next);
  };
  return {
    get,
    page: Math.max(Number(params.get("page")) || 1, 1),
    apply: (values) => write(values, false),
    setPage: (page) => write({ page: page > 1 ? page : "" }, true),
    open: (id) => write({ id }, true),
    // `userId` and `orderId` are the older forms of `id`.
    close: () => write({ id: "", userId: "", orderId: "" }, true),
  };
}

/** Loads a list whenever `query` changes. `fetchList(query)` returns { items, … } and must not change between renders. */
export function useList(fetchList, query) {
  const key = JSON.stringify(query);
  const [state, setState] = useState({ items: [], loading: true, error: "" });
  const latest = useRef(0);

  const reload = useCallback(async () => {
    const turn = ++latest.current;
    setState((prev) => ({ ...prev, loading: true }));
    try {
      const data = await fetchList(JSON.parse(key));
      if (turn === latest.current) setState({ ...data, loading: false, error: "" });
    } catch (err) {
      if (turn !== latest.current) return;
      toast.error(apiMessage(err));
      setState({ items: [], loading: false, error: apiMessage(err) });
    }
  }, [fetchList, key]);

  useEffect(() => {
    reload();
  }, [reload]);

  return { ...state, reload };
}

/** Previous / Next for lists the server hands out a slice at a time. Starts over when `query` changes. */
export function useCursor(query) {
  const key = JSON.stringify(query);
  const [state, setState] = useState({ key, cursors: [] });
  const cursors = state.key === key ? state.cursors : [];
  return {
    cursor: cursors[cursors.length - 1] || "",
    page: cursors.length + 1,
    next: (cursor) => setState({ key, cursors: [...cursors, cursor] }),
    previous: () => setState({ key, cursors: cursors.slice(0, -1) }),
  };
}

/** Loads the open record. `fetchRecord(id)` must not change between renders. */
export function useRecord(id, fetchRecord) {
  const [state, setState] = useState({ id: "", record: null, error: "" });
  const current = useRef(id);

  const reload = useCallback(async () => {
    current.current = id;
    if (!id) return;
    try {
      const record = await fetchRecord(id);
      if (current.current === id) setState({ id, record, error: "" });
    } catch (err) {
      if (current.current === id) setState({ id, record: null, error: apiMessage(err) });
    }
  }, [id, fetchRecord]);

  useEffect(() => {
    reload();
  }, [reload]);

  const ready = state.id === id;
  return {
    record: ready ? state.record : null,
    error: ready ? state.error : "",
    loading: Boolean(id) && !ready,
    reload,
  };
}

/** Names for a list of user ids: { id: user | null }. An id missing from the result is still loading. */
export function usePeople(ids) {
  const [people, setPeople] = useState({});
  const asked = useRef(new Set());
  const key = [...new Set(ids.filter(Boolean).map(String))].sort().join(",");

  useEffect(() => {
    const missing = key ? key.split(",").filter((id) => !asked.current.has(id)) : [];
    if (!missing.length) return;
    missing.forEach((id) => asked.current.add(id));
    (async () => {
      let refused = false;
      for (let i = 0; i < missing.length; i += 4) {
        const found = await Promise.all(
          missing.slice(i, i + 4).map(async (id) => {
            if (refused) return [id, null];
            try {
              return [id, unwrapCommunityData(await getAdminCommunityUser(id))?.user || null];
            } catch (err) {
              // Someone without Community access sees ids, and is not asked again for every row.
              if (err?.status === 403) refused = true;
              return [id, null];
            }
          }),
        );
        setPeople((prev) => ({ ...prev, ...Object.fromEntries(found) }));
      }
    })();
  }, [key]);

  return people;
}

/** Every row of a list the server hands out in slices. `fetchSlice(cursor)` resolves to { items, nextCursor }. */
export async function fetchEverything(fetchSlice) {
  const items = [];
  let cursor = "";
  for (let i = 0; i < 50; i += 1) {
    const slice = await fetchSlice(cursor);
    items.push(...slice.items);
    if (!slice.nextCursor || slice.nextCursor === cursor) break;
    cursor = slice.nextCursor;
  }
  return items;
}
