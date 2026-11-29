---
description: Build a full-stack Next.js + Supabase feature end to end — schema, RLS, data layer, Server Actions, UI, and review.
argument-hint: <feature description>
---

# New Feature

Build this feature: $ARGUMENTS

Work in this order and keep the user informed between phases.

1. **Plan.** Summarize the feature in 3–5 bullets: data needed, pages/components, mutations, who can access what. Ask only if a decision would materially change the design.
2. **Schema.** If new data is needed, use the **migration-planner** agent. RLS is mandatory. Regenerate types.
3. **Reads.** Add functions to `src/lib/data/` following **supabase-data-layer**.
4. **Writes.** Add Server Actions following **server-actions-forms**: auth check, Zod validation, generic errors, revalidation.
5. **UI.** Server Components by default; small client components for forms and interactivity. Include loading, empty, and error states.
6. **Verify.** Run lint, typecheck, build, and tests if present. Fix failures.
7. **Review.** Run the **nextjs-supabase-reviewer** agent on the diff and fix every "must fix" item.
8. **Report** what was built, files changed, checks run with results, and anything left undone.
