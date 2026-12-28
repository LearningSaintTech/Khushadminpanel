import { useSyncExternalStore } from "react";

const listeners = new Set();
const lists = {};

// Admin and sub-admin have the same pages, so they share one list.
const keyOf = (basePath) => (["/admin", "/subadmin"].includes(basePath)
  ? "khush.admin.sidebar.favourites"
  : `khush${basePath.replace("/", ".")}.sidebar.favourites`);

function read(key) {
  if (!lists[key]) {
    try {
      const saved = JSON.parse(localStorage.getItem(key));
      lists[key] = Array.isArray(saved) ? saved : [];
    } catch {
      lists[key] = [];
    }
  }
  return lists[key];
}

function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function toggle(key, to) {
  const current = read(key);
  lists[key] = current.includes(to) ? current.filter((item) => item !== to) : [...current, to];
  try {
    localStorage.setItem(key, JSON.stringify(lists[key]));
  } catch {
    // Private windows may refuse storage; the choice then lasts for this visit.
  }
  listeners.forEach((listener) => listener());
}

/** Favourite pages of one panel, kept in this browser and shared by the page header and the menu. */
export function useFavourites(basePath) {
  const key = keyOf(basePath);
  const favourites = useSyncExternalStore(subscribe, () => read(key));
  return [favourites, (to) => toggle(key, to)];
}
