"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

const updateDate = new Intl.DateTimeFormat("en-MY", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Kuala_Lumpur",
});

const eventFields = [
  ["title", "Event name"],
  ["location", "Venue"],
  ["event_date", "Start", true],
  ["ends_at", "End", true],
  ["registration_closes_at", "Registration deadline", true],
  ["category", "Category"],
  ["status", "Status"],
  ["capacity", "Capacity"],
  ["description", "Description"],
  ["banner_url", "Banner"],
];

function formatChangeValue(value, isDate) {
  if (value == null || value === "") return "Unspecified";
  return isDate ? updateDate.format(new Date(value)) : String(value);
}

function eventChangeLines(changes) {
  return eventFields.flatMap(([field, label, isDate]) => {
    const change = changes?.[field];
    if (!change) return [];
    if (!Object.hasOwn(change, "after")) return [`${label} updated`];

    return [`${label}: ${formatChangeValue(change.before, isDate)} → ${formatChangeValue(change.after, isDate)}`];
  });
}

function readSavedUpdates(key) {
  try {
    const saved = JSON.parse(window.localStorage.getItem(key));
    return saved && typeof saved === "object" && !Array.isArray(saved) ? saved : {};
  } catch {
    return {};
  }
}

export default function NotificationBell({ userId }) {
  const [updates, setUpdates] = useState([]);
  const [seen, setSeen] = useState({});
  const [status, setStatus] = useState("loading");
  const [openPath, setOpenPath] = useState(null);
  const pathname = usePathname();
  const root = useRef(null);
  const button = useRef(null);
  const panelId = useId();
  const storageKey = `pingus:event-updates:${userId}`;
  const open = openPath !== null && openPath === pathname;
  const unreadCount = updates.filter((update) => seen[update.id] !== update.changedAt).length;

  useEffect(() => {
    let active = true;
    let loading = false;
    const supabase = createClient();

    async function refresh() {
      if (loading) return;
      loading = true;
      try {
        const getUpdates = (eventFields) => supabase
          .from("registrations")
          .select(`created_at, events!inner(${eventFields})`)
          .eq("user_id", userId)
          .neq("status", "cancelled")
          .not("events.details_changed_at", "is", null);

        const fields = "id, title, details_changed_at";
        let result = await getUpdates(`${fields}, details_changes`);
        if (result.error?.code === "42703") result = await getUpdates(fields);
        if (!active) return;
        if (result.error) throw result.error;
        const latestByEvent = new Map();
        for (const booking of result.data ?? []) {
          const event = booking.events;
          if (event && Date.parse(event.details_changed_at) > Date.parse(booking.created_at)) {
            latestByEvent.set(event.id, {
              id: event.id,
              title: event.title,
              changedAt: event.details_changed_at,
              changeLines: eventChangeLines(event.details_changes),
            });
          }
        }
        setUpdates([...latestByEvent.values()].sort((a, b) =>
          Date.parse(b.changedAt) - Date.parse(a.changedAt)
        ));
        const saved = readSavedUpdates(storageKey);
        setSeen((previous) => ({ ...previous, ...saved }));
        setStatus("ready");
      } catch {
        if (active) setStatus("error");
      } finally {
        loading = false;
      }
    }

    refresh();
    const poll = window.setInterval(refresh, 60_000);
    window.addEventListener("focus", refresh);
    return () => {
      active = false;
      window.clearInterval(poll);
      window.removeEventListener("focus", refresh);
    };
  }, [storageKey, userId]);

  useEffect(() => {
    if (!open) return;

    function dismissOutside(event) {
      if (!root.current?.contains(event.target)) setOpenPath(null);
    }

    function dismissOnEscape(event) {
      if (event.key === "Escape") {
        setOpenPath(null);
        button.current?.focus();
      }
    }

    document.addEventListener("pointerdown", dismissOutside);
    document.addEventListener("keydown", dismissOnEscape);
    return () => {
      document.removeEventListener("pointerdown", dismissOutside);
      document.removeEventListener("keydown", dismissOnEscape);
    };
  }, [open]);

  function markRead(items) {
    const next = { ...readSavedUpdates(storageKey), ...seen };
    for (const item of items) next[item.id] = item.changedAt;
    setSeen(next);
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      // Read status still works for the current session.
    }
  }

  return (
    <div ref={root} className="md:relative">
      <button
        ref={button}
        type="button"
        aria-label={unreadCount ? `Notifications, ${unreadCount} unread` : "Notifications"}
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        onClick={() => setOpenPath(open ? null : pathname)}
        className="relative rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-sm hover:border-[#C6A0D4]"
      >
        <span aria-hidden="true">🔔</span>
        {unreadCount > 0 && (
          <span aria-hidden="true" className="absolute -right-1.5 -top-1.5 min-w-4 rounded-full bg-[#A234C4] px-1 text-center text-[10px] font-bold text-white">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <section id={panelId} aria-label="Event notifications" className="absolute right-4 top-full z-50 mt-2 w-[calc(100vw_-_2rem)] max-w-xs overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-xl md:right-0">
          <div className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] px-4 py-3">
            <h2 className="text-sm font-semibold">Notifications</h2>
            {unreadCount > 0 && (
              <button type="button" onClick={() => markRead(updates)} className="text-xs font-semibold underline">
                Mark all as read
              </button>
            )}
          </div>
          {status === "error" && <p role="status" className="p-4 text-sm">Couldn’t refresh notifications.</p>}
          {status === "loading" && <p role="status" className="p-4 text-sm">Loading updates…</p>}
          {status === "ready" && updates.length === 0 && <p className="p-4 text-sm">No event updates yet.</p>}
          {updates.length > 0 && (
            <ul className="max-h-80 divide-y divide-[var(--border-subtle)] overflow-y-auto">
              {updates.map((update) => (
                <li key={update.id}>
                  <Link
                    href={`/events/${update.id}`}
                    onClick={() => {
                      markRead([update]);
                      setOpenPath(null);
                    }}
                    className="block px-4 py-3 hover:bg-[var(--bg-canvas)] focus-visible:bg-[var(--bg-canvas)]"
                  >
                    <span className="flex items-start gap-2 text-sm font-semibold">
                      {seen[update.id] !== update.changedAt && (
                        <><span className="mt-1.5 size-2 shrink-0 rounded-full bg-[#A234C4]" aria-hidden="true" /><span className="sr-only">Unread. </span></>
                      )}
                      <span className="break-words">Event updated · {update.title}</span>
                    </span>
                    {update.changeLines.length > 0 && (
                      <span className="my-1 block space-y-1 text-xs text-[var(--text-secondary)]">
                        {update.changeLines.map((line) => (
                          <span key={line} className="block break-words">{line}</span>
                        ))}
                      </span>
                    )}
                    <time className="text-xs text-[var(--text-muted)]" dateTime={update.changedAt}>
                      {updateDate.format(new Date(update.changedAt))}
                    </time>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}
