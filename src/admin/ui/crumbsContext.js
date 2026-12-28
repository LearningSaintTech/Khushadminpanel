import { createContext } from "react";

/** The spot after the module name in the page header. undefined: a panel without that header; null: still mounting. */
export const CrumbsContext = createContext(undefined);
