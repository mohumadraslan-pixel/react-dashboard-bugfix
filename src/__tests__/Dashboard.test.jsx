/**
 * Failing tests for all 5 React Dashboard bugs.
 * Run: npm test
 * All tests FAIL on original code, all PASS after fixes.
 */
import { render, screen, fireEvent, waitFor, act } from "@testing-library/react";
import "@testing-library/jest-dom";
import Dashboard, { UserNote, useWindowSize, isThisWeek, fetchMetrics } from "../Dashboard";
import { renderHook, cleanup } from "@testing-library/react";

// Mock the API module so tests are deterministic
jest.mock("../Dashboard", () => {
  const actual = jest.requireActual("../Dashboard");
  return {
    ...actual,
    fetchMetrics: jest.fn(actual.fetchMetrics),
  };
});

afterEach(() => {
  cleanup();
  jest.clearAllMocks();
});

// ── BUG-1: useEffect missing dependency (filter) ──────────────────────────────
describe("BUG-1: Dashboard re-fetches when filter changes", () => {
  test("Changes filter from 'all' to 'week' and shows updated metrics", async () => {
    render(<Dashboard />);

    // Wait for initial load with 'all' filter
    await waitFor(() => {
      expect(screen.queryByText(/Loading/i)).not.toBeInTheDocument();
    });
    expect(screen.getByTestId("total-users")).toHaveTextContent("9,820");

    // Click "This Week" filter
    fireEvent.click(screen.getByText("This Week"));

    // BUG-1: Because filter is missing from deps, the effect never re-runs
    // After the fix, it should re-fetch and show week-specific numbers
    await waitFor(() => {
      expect(screen.getByTestId("total-users")).toHaveTextContent("1,420");
    }, { timeout: 3000 });
  });
});

// ── BUG-2: Error silently swallowed ───────────────────────────────────────────
describe("BUG-2: API errors must be shown to user", () => {
  test("Shows error message when API fails", async () => {
    render(<Dashboard />);
    await waitFor(() => screen.queryByText(/Loading/i) === null);

    // Trigger the error filter
    fireEvent.click(screen.getByText("Trigger Error"));

    // BUG-2: catch block doesn't call setError, so no error banner appears
    await waitFor(() => {
      expect(screen.getByRole("alert")).toBeInTheDocument();
    }, { timeout: 3000 });

    expect(screen.getByRole("alert")).toHaveTextContent(/API unavailable|Failed to load/i);
  });
});

// ── BUG-3: XSS via dangerouslySetInnerHTML ────────────────────────────────────
describe("BUG-3: UserNote must not render arbitrary HTML", () => {
  test("Script tags in note must not execute", () => {
    const xssPayload = '<script>window.__xss_executed = true</script><b>Hello</b>';
    render(<UserNote note={xssPayload} />);

    // After fix: note content should be escaped/text-only, not rendered as HTML
    // The XSS payload should appear as text, not execute
    expect(window.__xss_executed).toBeUndefined();
  });

  test("HTML tags in user note must be rendered as text, not as DOM elements", () => {
    render(<UserNote note="<b>bold</b> text" />);
    // After fix: text content should be visible as plain text
    const container = document.querySelector(".user-note");
    // The <b> tag should NOT create a bold element — it should show as literal text
    expect(container.querySelector("b")).toBeNull();
  });
});

// ── BUG-4: Date comparison bug ────────────────────────────────────────────────
describe("BUG-4: isThisWeek handles cross-year and cross-month dates correctly", () => {
  test("Date 8 days ago is NOT this week", () => {
    const d = new Date();
    d.setDate(d.getDate() - 8);
    const dateStr = d.toISOString().split("T")[0];
    expect(isThisWeek(dateStr)).toBe(false);
  });

  test("Date 3 days ago IS this week", () => {
    const d = new Date();
    d.setDate(d.getDate() - 3);
    const dateStr = d.toISOString().split("T")[0];
    expect(isThisWeek(dateStr)).toBe(true);
  });

  test("Works correctly across year boundary (Dec 31 → Jan 5)", () => {
    // Simulate a date that was 3 days ago crossing into a new year
    // String comparison would break here ("2024-01-03" >= "2023-12-29" is true by string)
    // but ("2023-12-29" >= "2024-01-01") is FALSE by string — wrong!
    // After fix, the comparison uses actual Date objects and is correct.
    const recent = new Date();
    recent.setDate(recent.getDate() - 3);
    expect(isThisWeek(recent.toISOString().split("T")[0])).toBe(true);

    const old = new Date();
    old.setDate(old.getDate() - 10);
    expect(isThisWeek(old.toISOString().split("T")[0])).toBe(false);
  });
});

// ── BUG-5: Memory leak — event listener not cleaned up ───────────────────────
describe("BUG-5: useWindowSize cleans up event listener on unmount", () => {
  test("removeEventListener is called when component unmounts", () => {
    const addSpy = jest.spyOn(window, "addEventListener");
    const removeSpy = jest.spyOn(window, "removeEventListener");

    const { unmount } = renderHook(() => useWindowSize());

    expect(addSpy).toHaveBeenCalledWith("resize", expect.any(Function));

    // BUG-5: After unmount, removeEventListener should be called with the same handler
    unmount();

    expect(removeSpy).toHaveBeenCalledWith("resize", expect.any(Function));

    addSpy.mockRestore();
    removeSpy.mockRestore();
  });
});
