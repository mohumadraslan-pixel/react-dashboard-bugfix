# React Analytics Dashboard — Bug Fix Challenge

A React analytics dashboard with 5 deliberate bugs.

## Setup

```bash
npm install
npm test     # should FAIL initially
```

## Task

Find and fix all 5 bugs in `src/Dashboard.jsx` so `npm test` passes completely.

Each bug is marked with a `// BUG-N` comment and a `// FIXME` hint.

**Hints:** The bugs cover: React hook dependency arrays, silent error handling,
XSS vulnerabilities, date comparison logic, and memory leaks.

## Bug Categories

| Bug | Location | Type |
|-----|----------|------|
| BUG-1 | `useEffect` deps | Stale closure / missing dependency |
| BUG-2 | `catch` block | Silent error (empty catch) |
| BUG-3 | `UserNote` component | XSS via dangerouslySetInnerHTML |
| BUG-4 | `isThisWeek()` | Wrong date comparison (string vs Date) |
| BUG-5 | `useWindowSize()` hook | Memory leak (no cleanup) |
