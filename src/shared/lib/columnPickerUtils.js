import { useMemo, useState } from "react";

export function defaultVisibleKeysFor(columns) {
  return columns.filter((c) => c.defaultVisible).map((c) => c.key);
}

function loadVisibleColumnsFromStorage(storageKey, columns) {
  const fallback = defaultVisibleKeysFor(columns);
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return fallback;
    const validKeys = new Set(columns.map((c) => c.key));
    const always = columns.filter((c) => c.alwaysVisible).map((c) => c.key);
    const keys = [...new Set([...always, ...parsed.filter((k) => validKeys.has(k))])];
    return keys.length ? keys : fallback;
  } catch {
    return fallback;
  }
}

export function persistVisibleColumns(storageKey, keys) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(keys));
  } catch {
    /* ignore */
  }
}

/** Which columns of a table are shown, remembered on this computer. Give the result to <ColumnPicker>. */
export function useColumnChoice(storageKey, columns) {
  const [state, setState] = useState(() => ({ storageKey, keys: loadVisibleColumnsFromStorage(storageKey, columns) }));
  let { keys } = state;
  if (state.storageKey !== storageKey) {
    keys = loadVisibleColumnsFromStorage(storageKey, columns);
    setState({ storageKey, keys });
  }
  const save = (next) => {
    setState({ storageKey, keys: next });
    persistVisibleColumns(storageKey, next);
  };
  return {
    columns,
    keys,
    active: useMemo(() => columns.filter((c) => keys.includes(c.key)), [columns, keys]),
    toggle: (key) => {
      if (columns.find((c) => c.key === key)?.alwaysVisible) return;
      const next = keys.includes(key) ? keys.filter((k) => k !== key) : [...keys, key];
      if (next.length) save(next);
    },
    reset: () => save(defaultVisibleKeysFor(columns)),
    showAll: () => save(columns.map((c) => c.key)),
  };
}
