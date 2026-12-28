import { Link } from "react-router-dom";
import { Star } from "lucide-react";
import { cx } from "../ui/cx";
import { tabName } from "./menuTools";
import { useFavourites } from "./useFavourites";

/** One row: module name, main buttons, and the module's pages as tabs joined to the page below.
    On phones, and where they do not fit, the tabs take a row of their own.
    `controls` is anything the panel keeps in view on every page. */
export default function ModuleHeader({ basePath, active, onSlot, controls }) {
  const [favourites, toggleFavourite] = useFavourites(basePath);
  const { module, tab } = active;
  const ModuleIcon = module.icon;
  const isFavourite = favourites.includes(tab.to);

  return (
    <div className="flex shrink-0 flex-wrap items-end gap-x-3 border-b border-line bg-paper px-3 sm:px-4">
      <div className="flex module-crumbs min-h-10 min-w-0 grow basis-full flex-wrap items-center gap-y-1 py-1 lg:basis-auto">
        <p className="crumb-arrow flex h-8 shrink-0 items-center gap-2 text-[15px] font-semibold tracking-tight text-white">
          <ModuleIcon size={15} className="shrink-0" aria-hidden />
          {module.title}
        </p>
        <Link to={`${basePath}/${tab.to}`} className="crumb-arrow crumb-tab">
          {tabName(tab)}
        </Link>
        <div ref={onSlot} className="contents" />
        <button
          type="button"
          className={cx("crumb-star ml-1.5 grid size-7 shrink-0 place-items-center rounded-full border border-line bg-paper shadow-sm transition hover:bg-sunken", isFavourite ? "text-brand-700" : "text-muted hover:text-ink")}
          aria-pressed={isFavourite}
          aria-label={`${isFavourite ? "Remove" : "Add"} ${tabName(tab)} ${isFavourite ? "from" : "to"} favourites`}
          title={isFavourite ? "Remove this page from favourites" : "Keep this page in favourites"}
          onClick={() => toggleFavourite(tab.to)}
        >
          <Star size={14} fill={isFavourite ? "currentColor" : "none"} />
        </button>
      </div>
      {controls ? <div className="ml-auto flex min-h-10 flex-wrap items-center justify-end gap-2 py-1">{controls}</div> : null}
      {module.tabs.length > 1 ? (
        <nav className="-mb-px ml-auto flex w-fit max-w-full flex-wrap justify-end gap-1 pt-1" aria-label={`${module.title} pages`}>
          {module.tabs.map((item) => {
            const isActive = item.to === tab.to;
            return (
              <Link
                key={item.to}
                to={`${basePath}/${item.to}`}
                aria-current={isActive ? "page" : undefined}
                className={cx(
                  "flex h-9 shrink-0 items-center rounded-t-lg border px-3 text-[13px] font-semibold whitespace-nowrap transition-colors",
                  // The current tab is filled like the module name; the others are tinted, so all of them stand out.
                  isActive
                    ? "border-brand-700 bg-brand-700 text-white"
                    : "border-brand-200 bg-brand-50 text-brand-800 hover:bg-brand-100",
                )}
              >
                {item.label}
                {item.count != null ? <span className="ml-1.5 text-[12px] font-medium tabular-nums opacity-80">{item.count}</span> : null}
              </Link>
            );
          })}
        </nav>
      ) : null}
    </div>
  );
}
