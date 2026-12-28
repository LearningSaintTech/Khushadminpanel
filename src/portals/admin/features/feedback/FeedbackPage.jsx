import { useCallback, useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import toast from "react-hot-toast";
import { getAllFeedbacks } from "./feedbackApi";
import { ListActions } from "../../../../shared/ui/ListActions";
import { ListWithPanel, RecordPanel } from "../../../../shared/ui/RecordPanel";
import { rowPanelProps } from "../../../../shared/ui/rowPanel";
import { Button, EmptyState, Pagination } from "../../../../shared/ui/ui";

const LIMIT = 20;
const th = "px-3 py-2 text-left text-[12px] font-semibold text-stone-500";

const formatDate = (date) =>
  date
    ? new Date(date).toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })
    : "—";

export default function MakeFeedback() {
  const [feedbacks, setFeedbacks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  /** Feedback shown beside the list. */
  const [panelId, setPanelId] = useState(null);
  const panelItem = feedbacks.find((item) => item._id === panelId);

  const fetchFeedbacks = useCallback(async () => {
    setLoading(true);
    try {
      const response = await getAllFeedbacks(page, LIMIT);
      setFeedbacks(response?.data?.suggestions || []);
      setTotal(response?.data?.pagination?.total || 0);
    } catch (error) {
      toast.error(error?.response?.data?.message || "Failed to fetch feedbacks");
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    fetchFeedbacks();
  }, [fetchFeedbacks]);

  return (
    <div className="text-stone-900">
      <div className="list-bar flex items-center">
        <h1>User feedback</h1>
        <ListActions>
          <Button size="sm" variant="secondary" onClick={fetchFeedbacks} disabled={loading}>
            <RefreshCw size={13} className={loading ? "animate-spin" : ""} aria-hidden /> Refresh
          </Button>
        </ListActions>
      </div>
      <ListWithPanel
        panel={
          panelItem ? (
            <RecordPanel
              title={panelItem.userName || "Customer"}
              subtitle={formatDate(panelItem.createdAt)}
              onClose={() => setPanelId(null)}
              sections={[
                { title: "Contact", rows: [["Phone", panelItem.phone]] },
                { title: "Feedback", text: panelItem.text },
              ]}
            />
          ) : null
        }
      >
        <div className="list-table overflow-auto">
          {loading && !feedbacks.length ? (
            <p className="py-12 text-center text-[13px] text-stone-500">Loading…</p>
          ) : !feedbacks.length ? (
            <EmptyState title="No feedback yet" description="What customers write will appear here." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-[13px]">
                <thead className="bg-canvas-muted">
                  <tr>
                    <th className={th}>Customer</th>
                    <th className={`${th} hidden sm:table-cell`}>Phone</th>
                    <th className={th}>Feedback</th>
                    <th className={`${th} hidden md:table-cell`}>Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {feedbacks.map((item) => (
                    <tr
                      key={item._id}
                      {...rowPanelProps({
                        open: panelId === item._id,
                        onToggle: () => setPanelId((id) => (id === item._id ? null : item._id)),
                        label: `Read feedback from ${item.userName || "customer"}`,
                      })}
                    >
                      <td className="px-3 py-2 font-medium">{item.userName || "—"}</td>
                      <td className="hidden px-3 py-2 whitespace-nowrap text-stone-600 sm:table-cell">{item.phone || "—"}</td>
                      <td className="px-3 py-2 text-stone-700"><span className="line-clamp-2">{item.text}</span></td>
                      <td className="hidden px-3 py-2 whitespace-nowrap text-stone-500 md:table-cell">{formatDate(item.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {total > LIMIT ? <Pagination page={page} limit={LIMIT} total={total} onPage={setPage} /> : null}
        </div>
      </ListWithPanel>
    </div>
  );
}
