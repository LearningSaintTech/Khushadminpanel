import { useSyncExternalStore } from "react";

const KEY = "khush.admin.sidebar.favourites";
const listeners = new Set();

function read() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

let current = read();

function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function toggle(to) {
  current = current.includes(to) ? current.filter((item) => item !== to) : [...current, to];
  try {
    localStorage.setItem(KEY, JSON.stringify(current));
  } catch {
    // Private windows may refuse storage; the choice then lasts for this visit.
  }
  listeners.forEach((listener) => listener());
}

/** Favourite pages, kept in this browser and shared by the page header and the menu. */
export function useFavourites() {
  const favourites = useSyncExternalStore(subscribe, () => current);
  return [favourites, toggle];
}
