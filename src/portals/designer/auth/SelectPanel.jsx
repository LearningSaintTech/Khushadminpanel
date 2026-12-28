import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { jwtDecode } from "jwt-decode";
import { setRole, setToken } from "../../../shared/store/globalSlice";
import {
  canSwitchDesignerPanels,
  clearOtherPanelSessions,
  decodeTokenRole,
  getStashedDesignerOpsToken,
  getValidTokenRole,
  isTokenExpired,
  markDesignerPanelSwitchable,
  stashDesignerOpsToken,
} from "../../../shared/auth/authRole";
import { designerApi } from "../designerApi";
import { AuthCard } from "../../../shared/auth/AuthCard";
import { Alert, Avatar, Badge, Button, Input } from "../../../shared/ui/ui";
import { readPanelName } from "./panelName";

function readCachedPanels() {
  try {
    const raw = sessionStorage.getItem("designerPanelOptions");
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/**
 * Choose / switch designer panel.
 * - DESIGNER_OPS after OTP → pick first panel
 * - DESIGNER with ?switch=1 (sidebar "Back to designers") → pick another without logout
 */
export default function DesignerSelectPanel() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const dispatch = useDispatch();
  const rehydrated = useSelector((state) => state._persist?.rehydrated);
  const reduxToken = useSelector((state) => state.global?.token);

  const switchMode =
    searchParams.get("switch") === "1" ||
    Boolean(location.state?.switch) ||
    canSwitchDesignerPanels();

  const [panels, setPanels] = useState(() => readCachedPanels());
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [selectingId, setSelectingId] = useState("");
  const [error, setError] = useState("");
  const [ready, setReady] = useState(false);
  const currentName = readPanelName();

  useEffect(() => {
    if (rehydrated !== true) return;

    const validRole = getValidTokenRole(reduxToken);
    const decodedRole = decodeTokenRole(reduxToken);

    // Switching panels while already working as a designer — stay on this page.
    if (validRole === "DESIGNER" && switchMode) {
      setReady(true);
      return;
    }

    if (validRole === "DESIGNER" && !switchMode) {
      navigate("/designer/dashboard", { replace: true });
      return;
    }

    if (validRole === "DESIGNER_OPS") {
      setReady(true);
      return;
    }

    // Expired ops token in stash — try restore for switch / list.
    const stashed = getStashedDesignerOpsToken();
    if (stashed && (!reduxToken || isTokenExpired(reduxToken) || decodedRole === "DESIGNER")) {
      if (!isTokenExpired(stashed)) {
        console.log("[Designer] select-panel: restoring ops token from stash");
        dispatch(setToken(stashed));
        dispatch(setRole("DESIGNER_OPS"));
        setReady(true);
        return;
      }
    }

    // Still have a designer token but switch flag — allow list (API may accept designer JWT).
    if (validRole === "DESIGNER" || decodedRole === "DESIGNER") {
      setReady(true);
      return;
    }

    console.warn("[Designer] select-panel: no session — login", {
      validRole,
      decodedRole,
      switchMode,
      hasStash: Boolean(stashed),
    });
    navigate("/designer/login", { replace: true });
  }, [rehydrated, reduxToken, navigate, switchMode, dispatch]);

  useEffect(() => {
    if (!ready) return;
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      setError("");

      const roleNow = getValidTokenRole(reduxToken);
      const stashedOps = getStashedDesignerOpsToken();
      const opsHeaders =
        stashedOps && !isTokenExpired(stashedOps)
          ? { Authorization: `Bearer ${stashedOps}` }
          : {};

      const tryLoad = async (headers = {}) => {
        const res = await designerApi.listPanels(headers);
        const payload = res?.data ?? res;
        return payload?.designers || payload?.data?.designers || [];
      };

      try {
        console.log("[Designer] listPanels →", { role: roleNow, switchMode });
        // Prefer ops token for list when switching as DESIGNER.
        const headers =
          roleNow === "DESIGNER" && opsHeaders.Authorization ? opsHeaders : {};
        let list = await tryLoad(headers);
        if (!cancelled) {
          setPanels(Array.isArray(list) ? list : []);
          sessionStorage.setItem("designerPanelOptions", JSON.stringify(list || []));
        }
      } catch (err) {
        console.warn("[Designer] listPanels failed — retry with ops stash", err);
        if (opsHeaders.Authorization) {
          try {
            const list = await tryLoad(opsHeaders);
            if (!cancelled) {
              setPanels(Array.isArray(list) ? list : []);
              sessionStorage.setItem("designerPanelOptions", JSON.stringify(list || []));
              setError("");
              return;
            }
          } catch (err2) {
            console.error("[Designer] listPanels with ops token failed", err2);
          }
        }
        if (!cancelled && panels.length === 0) {
          setError(
            typeof err === "string"
              ? err
              : err?.message || "Failed to load designer panels",
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, reduxToken]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return panels;
    return panels.filter((p) => {
      const hay = `${p.name || ""} ${p.phoneNumber || ""} ${p.employeeId || ""} ${p.city || ""}`.toLowerCase();
      return hay.includes(q);
    });
  }, [panels, query]);

  const handleSelect = async (designerId) => {
    if (!designerId || selectingId) return;
    setSelectingId(String(designerId));
    setError("");
    try {
      const roleNow = getValidTokenRole(reduxToken);
      if (roleNow === "DESIGNER_OPS" && reduxToken) {
        stashDesignerOpsToken(reduxToken);
      }
      markDesignerPanelSwitchable();

      // select-panel requires DESIGNER_OPS. When switching (Anisha → Sakshi) we are DESIGNER —
      // call the API with the stashed ops token without putting OPS into Redux (avoids login redirect).
      const stashedOps = getStashedDesignerOpsToken();
      const authTokenForSelect =
        roleNow === "DESIGNER_OPS"
          ? reduxToken
          : stashedOps && !isTokenExpired(stashedOps)
            ? stashedOps
            : reduxToken;

      const headers =
        authTokenForSelect && authTokenForSelect !== reduxToken
          ? { Authorization: `Bearer ${authTokenForSelect}` }
          : {};

      console.log("[Designer] selectPanel →", {
        designerId,
        roleNow,
        usingOpsStash: Boolean(
          authTokenForSelect &&
            stashedOps &&
            authTokenForSelect === stashedOps &&
            roleNow !== "DESIGNER_OPS",
        ),
      });

      const res = await designerApi.selectPanel({ designerId }, headers);
      const payload = res?.data ?? res;
      const token = payload?.accessToken;
      if (!token) throw new Error("Could not open designer panel");
      let role = String(payload?.role || "").toUpperCase();
      if (!role) role = String(jwtDecode(token)?.role || "").toUpperCase();
      if (role !== "DESIGNER") throw new Error("Invalid panel token");

      // Keep ops stash for the next switch; only clear unrelated panel sessions.
      clearOtherPanelSessions(role);
      markDesignerPanelSwitchable();
      if (stashedOps && !isTokenExpired(stashedOps)) {
        stashDesignerOpsToken(stashedOps);
      }

      dispatch(setToken(token));
      dispatch(setRole(role));
      if (payload?.designer?.name) {
        sessionStorage.setItem("designerPanelName", String(payload.designer.name));
      }
      console.log("[Designer] panel opened", {
        designerId,
        name: payload?.designer?.name,
        role,
      });
      navigate("/designer/dashboard", { replace: true });
    } catch (err) {
      console.error("[Designer] selectPanel failed", err);
      const status = err?.status || err?.response?.status;
      const msg =
        typeof err === "string"
          ? err
          : err?.message || "Failed to open panel";
      if (status === 401) {
        setError(
          "Could not switch panel (session expired for designer list). Please open the list again or log in once more.",
        );
      } else {
        setError(msg);
      }
    } finally {
      setSelectingId("");
    }
  };

  const goBackToCurrentPanel = () => {
    if (getValidTokenRole(reduxToken) === "DESIGNER") {
      navigate("/designer/dashboard");
      return;
    }
    navigate(-1);
  };

  if (!ready) {
    return <p className="flex min-h-screen items-center justify-center bg-canvas text-[13px] text-muted">Loading…</p>;
  }

  const switching = switchMode && getValidTokenRole(reduxToken) === "DESIGNER";
  return (
    <AuthCard
      wide
      title={switching ? "Switch designer" : "Choose a designer"}
      subtitle={
        switching
          ? `You are working as ${currentName || "this designer"}. Pick another designer to open their panel.`
          : "Pick whose panel you want to open. You can switch later from the top of the panel."
      }
    >
      <div className="space-y-3">
        <Input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search name, phone or employee ID"
          aria-label="Search designers"
        />
        {error ? <Alert>{error}</Alert> : null}
        <div className="scrollbar-thin max-h-[26rem] divide-y divide-line overflow-y-auto rounded-lg border border-line">
          {filtered.length ? (
            filtered.map((panel) => {
              const id = String(panel.designerId || panel._id);
              const isCurrent = currentName && String(panel.name || "").toLowerCase() === currentName.toLowerCase();
              return (
                <button
                  key={id}
                  type="button"
                  disabled={Boolean(selectingId)}
                  onClick={() => handleSelect(id)}
                  className={`flex w-full items-center gap-3 px-3 py-2.5 text-left transition-colors hover:bg-sunken disabled:opacity-60 ${isCurrent ? "bg-brand-50" : ""}`}
                >
                  {panel.profileImage ? (
                    <img src={panel.profileImage} alt="" className="size-9 rounded-full object-cover" />
                  ) : (
                    <Avatar name={panel.name || "Designer"} size={36} />
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-semibold text-ink">{panel.name || "Designer"}</span>
                    <span className="block truncate text-[12px] text-muted">{[panel.phoneNumber, panel.employeeId, panel.city].filter(Boolean).join(", ") || "—"}</span>
                  </span>
                  {isCurrent ? <Badge tone="brand">Open now</Badge> : null}
                  <span className="text-[12px] font-semibold text-ink">{selectingId === id ? "Opening…" : "Open"}</span>
                </button>
              );
            })
          ) : (
            <p className="py-10 text-center text-[13px] text-muted">{loading ? "Loading…" : "No designers found."}</p>
          )}
        </div>
        {switching ? <Button variant="secondary" className="w-full" onClick={goBackToCurrentPanel}>Stay with {currentName || "this designer"}</Button> : null}
      </div>
    </AuthCard>
  );
}
