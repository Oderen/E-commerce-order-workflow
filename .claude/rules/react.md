---
paths:
  - "../../frontend/**/*.{ts,tsx}"
---

# React Standards

- **Components & Props:** Write functional components with named exports. Define props using `interface <ComponentName>Props`. Avoid `React.FC`.
- **State & Data Fetching:** Keep server state in TanStack Query (or your project's data layer)—do not fetch data inside `useEffect`. Keep local UI state minimal.
- **Hooks:** Extract complex stateful logic into custom `use*` hooks. Keep `useEffect` dependency arrays exhaustive and accurate.
- **Component Boundaries:** Split components exceeding ~150 lines into smaller presentational subcomponents.
- **Styling:** [Specify your exact approach, e.g., "Use Tailwind utility classes only; use `cn()` for conditional classes."]
