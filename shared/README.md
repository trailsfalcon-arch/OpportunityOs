# OpportunityOS — Shared

Framework-agnostic TypeScript that `backend/`, `frontend/`, and `mobile/` all
import from, so the three never drift apart. Keep it dependency-free (plain
types, enums, small pure helpers, zod schemas) — no React, no NestJS.

Empty for now on purpose. Good first candidates to move here as the product
grows:

- **Enums** shared with the DB (`ApplicationStatus`, `WorkMode`, `AIAgentType`, …)
- **API DTOs / response shapes** (so the frontend's `api.ts` is fully typed)
- **Validation schemas** (zod) reused by backend DTOs and frontend forms

## Suggested usage (when populated)

```ts
// shared/index.ts
export * from './enums';
export * from './dto';
```

Import from a sibling folder with a relative path, or wire up a path alias in
each app's `tsconfig.json` (e.g. `"@shared/*": ["../shared/*"]`).
