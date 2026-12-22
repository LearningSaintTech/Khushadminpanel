/**
 * Unsent replies, kept in this browser per staff member and chat so closing the tab does not
 * lose them. Removed when sent, on support-agent logout, and after 7 days.
 */
const PREFIX = "khush:supportDraft:";
const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

const keyOf = (userId, ticketId) => `${PREFIX}${userId}:${ticketId}`;

export function clearDraft(userId, ticketId) {
  try {
    localStorage.removeItem(keyOf(userId, ticketId));
  } catch {
    /* storage blocked */
  }
}

/** `asNote` is saved too: a draft internal note must never come back as a customer reply. */
export function saveDraft(userId, ticketId, { text, asNote }) {
  if (!userId || !ticketId) return;
  if (!text.trim()) {
    clearDraft(userId, ticketId);
    return;
  }
  try {
    localStorage.setItem(keyOf(userId, ticketId), JSON.stringify({ text, asNote: Boolean(asNote), at: Date.now() }));
  } catch {
    /* storage blocked or full: the draft just isn't kept */
  }
}

export function loadDraft(userId, ticketId) {
  const none = { text: "", asNote: false };
  if (!userId || !ticketId) return none;
  try {
    const d = JSON.parse(localStorage.getItem(keyOf(userId, ticketId)) || "null");
    if (!d || typeof d.text !== "string") return none;
    if (Date.now() - Number(d.at || 0) > MAX_AGE_MS) {
      clearDraft(userId, ticketId);
      return none;
    }
    return { text: d.text, asNote: Boolean(d.asNote) };
  } catch {
    return none;
  }
}

/** Every draft of one staff member (logout on a shared computer). */
export function clearDraftsOf(userId) {
  if (!userId) return;
  try {
    Object.keys(localStorage)
      .filter((k) => k.startsWith(`${PREFIX}${userId}:`))
      .forEach((k) => localStorage.removeItem(k));
  } catch {
    /* storage blocked */
  }
}
