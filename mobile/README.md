# OpportunityOS — Mobile (planned)

Placeholder for the future mobile app. Nothing here yet.

## Intended approach

- **Expo (React Native)** — fastest path to iOS + Android from one codebase, and
  it reuses the same REST API the web frontend already talks to
  (`http://<host>:3001/api/v1`).
- Share TypeScript types (DTOs, enums, API response shapes) from the top-level
  [`../shared`](../shared) folder so the mobile app, web frontend, and backend
  never drift apart.

## When you're ready to start

```bash
cd mobile
npx create-expo-app@latest .
```

Then point its API client at the backend and import shared types from `../shared`.
No change to `backend/` or `frontend/` is required — that's the whole point of
keeping these three as independent, sibling folders.
