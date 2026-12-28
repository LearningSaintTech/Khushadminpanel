import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Card, NumberCards } from "../../../shared/ui/NumberCards";
import { ErrorState } from "../../../shared/ui/ui";
import { listDesignerItems } from "../designerApi";
import { DesignStatus } from "../inventory/DesignStatus";
import { DESIGN_STATUSES, formatProductTypeAndFit } from "../inventory/inventoryDisplay";

const LATEST_ITEMS = 300;

async function loadDashboard() {
  const [latest, ...byStatus] = await Promise.all([
    listDesignerItems({ page: 1, limit: LATEST_ITEMS }),
    ...DESIGN_STATUSES.map(({ key }) => listDesignerItems({ page: 1, limit: 1, status: key })),
  ]);
  const items = latest?.data?.items || [];
  const counts = DESIGN_STATUSES.map((step, i) => ({ ...step, count: Number(byStatus[i]?.data?.pagination?.total ?? 0) }));
  return {
    counts,
    total: counts.reduce((sum, c) => sum + c.count, 0),
    pieces: items.reduce((sum, item) => sum + (Number(item.totalProductionQty) || 0), 0),
    piecesArePartial: Number(latest?.data?.pagination?.total ?? 0) > items.length,
    recent: items.slice(0, 6),
  };
}

export default function DesignerDashboard() {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  const load = useCallback(
    () => loadDashboard().then(
      (result) => {
        setData(result);
        setError("");
      },
      (err) => setError(err?.message || "Please try again."),
    ),
    [],
  );
  useEffect(() => {
    load();
  }, [load]);

  if (error) return <ErrorState title="Could not load your numbers" message={error} onRetry={load} />;

  const counts = data?.counts || DESIGN_STATUSES;
  return (
    <div className="space-y-2.5">
      <h1>Dashboard</h1>
      <NumberCards
        loading={!data}
        items={[
          { label: "All designs", value: data?.total, onClick: () => navigate("/designer/inventory") },
          ...counts.map(({ key, label, count }) => ({ label, value: count, onClick: () => navigate(`/designer/inventory?status=${key}`) })),
          { label: "Pieces planned", value: data?.pieces.toLocaleString("en-IN"), note: data?.piecesArePartial ? `Latest ${LATEST_ITEMS} designs` : undefined },
        ]}
      />
      {data?.total ? (
        <Card title="Where my designs are">
          <div className="flex h-2.5 gap-0.5 overflow-hidden rounded-full">
            {counts.filter((c) => c.count).map(({ key, label, bar, count }) => (
              <span key={key} title={`${label}: ${count}`} className={bar} style={{ width: `${(count / data.total) * 100}%` }} />
            ))}
          </div>
          <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-muted">
            {counts.filter((c) => c.count).map(({ key, label, bar, count }) => (
              <li key={key} className="flex items-center gap-1.5">
                <span className={`size-2 rounded-full ${bar}`} />
                {label} {count}
              </li>
            ))}
          </ul>
        </Card>
      ) : null}
      <Card title="Latest designs" action={<Link to="/designer/inventory" className="text-[12px] font-semibold text-brand-700 hover:underline">See all designs</Link>}>
        {data?.recent.length ? (
          <ul className="divide-y divide-line">
            {data.recent.map((item) => (
              <li key={item._id}>
                <Link to={`/designer/inventory/edit/${item._id}`} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2 text-[13px] hover:bg-sunken">
                  <span className="font-semibold text-ink">{item.StyleNumber}</span>
                  <span className="mr-auto min-w-0 text-muted">{formatProductTypeAndFit(item)}</span>
                  <DesignStatus status={item.status} />
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="py-6 text-center text-[13px] text-muted">{data ? "No designs yet." : "Loading…"}</p>
        )}
      </Card>
    </div>
  );
}
