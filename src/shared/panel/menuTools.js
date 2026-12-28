/*
 * Helpers for a panel's menu. A menu is headings, then modules, then the pages of a module as tabs:
 *   [{ title, modules: [{ id, title, icon, section, count?, tabs: [{ to, label, name?, also?, keywords?, count? }] }] }]
 * `to` may carry a query ("orders?provider=DELHIVERY") when several tabs show one page in different ways.
 */

export const tabName = (tab) => tab.name || tab.label;

/** Pages whose name, module or keywords contain every word typed; closest names first. */
export function searchMenu(menu, query) {
  const typed = query.trim().toLowerCase();
  const words = typed.split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const rank = (hit) => {
    const name = tabName(hit.tab).toLowerCase();
    if (name === typed) return 0;
    if (name.startsWith(typed)) return 1;
    return name.includes(typed) ? 2 : 3;
  };
  return menu
    .flatMap((heading) => heading.modules.flatMap((module) => module.tabs.map((tab) => ({ module, tab }))))
    .filter(({ module, tab }) => {
      const haystack = `${tabName(tab)} ${module.title} ${tab.keywords || ""}`.toLowerCase();
      return words.every((word) => haystack.includes(word));
    })
    .sort((a, b) => rank(a) - rank(b));
}

function addressMatches(address, relPath, params) {
  const [path, query] = address.split("?");
  if (relPath !== path && !relPath.startsWith(`${path}/`)) return false;
  return [...new URLSearchParams(query)].every(([key, value]) => (params.get(key) || "").toLowerCase() === value.toLowerCase());
}

/** The module and tab a panel path belongs to: the longest address that matches wins. */
export function findActive(menu, relPath, search = "") {
  const params = new URLSearchParams(search);
  let best = null;
  let bestLength = 0;
  for (const heading of menu) {
    for (const module of heading.modules) {
      for (const tab of module.tabs) {
        for (const address of [tab.to, ...(tab.also || [])]) {
          if (address.length > bestLength && addressMatches(address, relPath, params)) {
            best = { module, tab };
            bestLength = address.length;
          }
        }
      }
    }
  }
  return best;
}
