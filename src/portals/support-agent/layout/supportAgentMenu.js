import { Headphones } from "lucide-react";

/** The chat lists. `all` loads every chat of the view (live work); the others come page by page. */
export const CHAT_VIEWS = [
  { id: "active", label: "Active", status: "ASSIGNED,IN_PROGRESS,WAITING_CUSTOMER", all: true },
  { id: "new", label: "New", status: "ASSIGNED", all: true },
  { id: "waiting", label: "Waiting on customer", status: "WAITING_CUSTOMER", all: true },
  { id: "resolved", label: "Resolved", status: "RESOLVED" },
  { id: "all", label: "All", status: "" },
];

/** `summary` is the agent's own numbers; tabs show them once they are loaded. */
export function supportAgentMenu(summary) {
  const counts = { active: summary?.open, waiting: summary ? summary.byStatus?.WAITING_CUSTOMER || 0 : undefined };
  return [
    {
      title: "My work",
      modules: [
        {
          id: "chats",
          title: "My chats",
          icon: Headphones,
          section: "support",
          count: summary?.unread || undefined,
          tabs: CHAT_VIEWS.map((view) => ({
            to: view.id === "active" ? "tickets" : `tickets?view=${view.id}`,
            label: view.label,
            name: `${view.label} chats`,
            count: counts[view.id],
          })),
        },
      ],
    },
  ];
}
