import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import { Button, EmptyState } from "../../../shared/ui/ui";
import { DriverPage } from "../layout/DriverPage";
import { OrderCardsLoading } from "../orders/OrderCard";
import { useNotification } from "../../../shared/context/NotificationContext";
import { notificationApi } from "../../../shared/api/notificationApi.js";
import { formatNotificationDate } from "../../../shared/lib/formatDate";

const PAGE_SIZE = 20;

export default function DriverNotificationsPage() {
  const navigate = useNavigate();
  const { markRead, markAllRead, unreadCount } = useNotification();
  const [list, setList] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  const loadPage = useCallback(async (pageNum = 1, append = false) => {
    setLoading(true);
    try {
      const data = await notificationApi.getList({ page: pageNum, limit: PAGE_SIZE });
      const items = data?.list ?? [];
      setList((prev) => (append ? [...prev, ...items] : items));
      setTotal(data?.total ?? 0);
      setPage(data?.page ?? pageNum);
    } catch {
      if (!append) setList([]);
      setTotal((t) => (append ? t : 0));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPage(1);
  }, [loadPage]);

  const handleMarkRead = async (id) => {
    await markRead(id);
    setList((prev) => prev.map((n) => (n._id === id ? { ...n, read: true } : n)));
  };

  const handleMarkAllRead = async () => {
    await markAllRead();
    setList((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const handleNotificationClick = (n) => {
    if (!n.read) handleMarkRead(n._id);
    if (n.module === "assignment" && n.referenceId) {
      navigate(`/driver/assignment/${n.referenceId}`);
    } else if (n.module === "order" && n.referenceId) {
      navigate("/driver/order-history");
    }
  };

  return (
    <DriverPage
      title="Notifications"
      detail={unreadCount ? `${unreadCount} unread` : ""}
      action={unreadCount ? <Button variant="secondary" onClick={handleMarkAllRead}>Mark all read</Button> : null}
    >
        {loading && !list.length ? (
          <OrderCardsLoading />
        ) : list.length === 0 ? (
          <EmptyState icon="bell" title="No notifications yet" description="News about your deliveries shows here." />
        ) : (
          <ul className="space-y-2.5">
            {list.map((n) => (
              <li key={n._id}>
                <button
                  type="button"
                  onClick={() => handleNotificationClick(n)}
                  className={`w-full text-left bg-white rounded-2xl p-4 shadow-sm border transition-all duration-150 hover:shadow-md active:scale-[0.99] ${
                    !n.read
                      ? "border-l-4 border-l-brand-600 border border-line"
                      : "border border-line"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-gray-900">{n.title}</p>
                      {n.body && (
                        <p className="text-sm text-gray-600 mt-1 line-clamp-2">{n.body}</p>
                      )}
                      {(n.module === "assignment" || n.module === "order") && n.referenceId && (
                        <span className="inline-flex items-center gap-1 text-[12px] font-medium text-gray-500 mt-2">
                          View details
                          <ChevronRight size={14} />
                        </span>
                      )}
                    </div>
                    <span className="text-[12px] text-muted shrink-0 whitespace-nowrap">
                      {formatNotificationDate(n.createdAt)}
                    </span>
                  </div>
                </button>
              </li>
            ))}
          </ul>
        )}

        {list.length < total ? (
          <Button variant="secondary" size="lg" className="w-full" loading={loading} onClick={() => loadPage(page + 1, true)}>Show more</Button>
        ) : null}
    </DriverPage>
  );
}
