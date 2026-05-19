/**
 * Analytics Dashboard — Bug Fix Challenge
 * ========================================
 * This component has 5 deliberate bugs. Find and fix all of them.
 * Each bug is marked with a BUG-N comment.
 */
import { useState, useEffect, useCallback } from "react";

// ── Mock API ──────────────────────────────────────────────────────────────────
export async function fetchMetrics(filter) {
  // Simulates an API call — returns different data based on filter
  return new Promise((resolve, reject) => {
    if (filter === "error") {
      reject(new Error("API unavailable"));
      return;
    }
    setTimeout(() => {
      resolve({
        totalUsers: filter === "week" ? 1420 : 9820,
        activeUsers: filter === "week" ? 312 : 2100,
        revenue: filter === "week" ? 4200.5 : 38000.0,
        events: [
          { id: 1, date: "2024-01-15", type: "signup", count: 45 },
          { id: 2, date: "2024-01-22", type: "purchase", count: 12 },
          { id: 3, date: "2023-12-28", type: "signup", count: 38 },
        ],
      });
    }, 10);
  });
}

// ── Utility ───────────────────────────────────────────────────────────────────

/**
 * BUG-4: Date comparison uses string comparison instead of Date objects.
 * "This week" filter is broken — it compares strings like "2024-01-22" > "2024-01-15"
 * which happens to work sometimes but fails across month/year boundaries.
 *
 * FIXME: Parse both dates with `new Date()` before comparing.
 */
export function isThisWeek(dateString) {
  const now = new Date();
  const weekAgo = new Date();
  weekAgo.setDate(now.getDate() - 7);

  // BUG-4: String comparison — doesn't work across year boundaries
  return dateString >= weekAgo.toISOString().split("T")[0] &&
         dateString <= now.toISOString().split("T")[0];
}

// ── Sub-components ────────────────────────────────────────────────────────────

/**
 * BUG-3: XSS vulnerability via dangerouslySetInnerHTML with unsanitized user input.
 * FIXME: Either use textContent (just render as text) or sanitize with DOMPurify.
 */
export function UserNote({ note }) {
  return (
    <div
      className="user-note"
      // BUG-3: Never pass user-controlled content to dangerouslySetInnerHTML
      dangerouslySetInnerHTML={{ __html: note }}
    />
  );
}

/**
 * BUG-5: Memory leak — resize event listener added but never cleaned up.
 * FIXME: Return a cleanup function from useEffect that removes the listener.
 */
export function useWindowSize() {
  const [size, setSize] = useState({ width: window.innerWidth, height: window.innerHeight });

  useEffect(() => {
    const handler = () => setSize({ width: window.innerWidth, height: window.innerHeight });
    // BUG-5: Event listener added, but no cleanup returned — memory leak on unmount
    window.addEventListener("resize", handler);
    // FIXME: return () => window.removeEventListener("resize", handler);
  }, []);

  return size;
}

// ── Main Dashboard Component ──────────────────────────────────────────────────

export default function Dashboard() {
  const [filter, setFilter] = useState("all");
  const [metrics, setMetrics] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  const loadMetrics = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchMetrics(filter);
      setMetrics(data);
      setError(null);
    } catch (err) {
      // BUG-2: Error swallowed silently — user sees nothing, setError never called
      // FIXME: setError(err.message || "Failed to load metrics");
    } finally {
      setLoading(false);
    }
  }, [filter]);

  // BUG-1: Missing `filter` in dependency array — stale closure
  // When filter changes, loadMetrics is not re-called with the new filter value
  // FIXME: dependency array should be [filter] or [loadMetrics]
  useEffect(() => {
    loadMetrics();
  }, []); // BUG-1: should be [filter] or [loadMetrics]

  const weekEvents = metrics?.events?.filter((e) => isThisWeek(e.date)) ?? [];

  return (
    <div className="dashboard">
      <header>
        <h1>Analytics Dashboard</h1>
        <div className="filters" role="group" aria-label="time filter">
          <button onClick={() => setFilter("all")} aria-pressed={filter === "all"}>All Time</button>
          <button onClick={() => setFilter("week")} aria-pressed={filter === "week"}>This Week</button>
          <button onClick={() => setFilter("error")} aria-pressed={filter === "error"}>Trigger Error</button>
        </div>
      </header>

      {error && <div role="alert" className="error-banner">{error}</div>}
      {loading && <div aria-busy="true">Loading...</div>}

      {metrics && !loading && (
        <main>
          <section className="metrics-grid" aria-label="key metrics">
            <div data-testid="total-users">Total Users: {metrics.totalUsers}</div>
            <div data-testid="active-users">Active Users: {metrics.activeUsers}</div>
            <div data-testid="revenue">Revenue: ${metrics.revenue.toLocaleString()}</div>
          </section>

          <section aria-label="this week events">
            <h2>This Week ({weekEvents.length} events)</h2>
            <ul>
              {weekEvents.map((e) => (
                <li key={e.id}>{e.type}: {e.count}</li>
              ))}
            </ul>
          </section>
        </main>
      )}
    </div>
  );
}
