import "./shared/lib/configureConsole.js";
import { warnIfProductionApiUrlMissing } from "./shared/api/apiConfig";
import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { Provider } from "react-redux";
import { PersistGate } from "redux-persist/integration/react";

import App from "./app/App";
import "./index.css";
import appStore, { persistor } from "./shared/store/appStore";
import { AuthSessionProvider } from "./shared/context/AuthSessionContext";

warnIfProductionApiUrlMissing();

// After a new version goes live an open tab still asks for the old page files. Load the new version, but at most once a minute.
window.addEventListener("vite:preloadError", (event) => {
  const last = Number(sessionStorage.getItem("khush.reloadedAt") || 0);
  if (Date.now() - last < 60_000) return;
  sessionStorage.setItem("khush.reloadedAt", String(Date.now()));
  event.preventDefault();
  window.location.reload();
});

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <Provider store={appStore}>
      <PersistGate
        loading={
          <div className="flex min-h-screen items-center justify-center bg-stone-100 text-sm text-stone-600">
            Loading…
          </div>
        }
        persistor={persistor}
      >
        <AuthSessionProvider>
          <BrowserRouter
            future={{
              v7_startTransition: true,
              v7_relativeSplatPath: true,
            }}
          >
            <App />
          </BrowserRouter>
        </AuthSessionProvider>
      </PersistGate>
    </Provider>
  </React.StrictMode>
);
