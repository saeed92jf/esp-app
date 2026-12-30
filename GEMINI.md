# ESP App Rules (`esp-app`)

Inherits universal rules from workspace root [../GEMINI.md](../GEMINI.md).
Read the domain guides before editing UI or routes:
- UI, dialogs, forms, icons, cards: [../docs/rules/ui-design-system.md](../docs/rules/ui-design-system.md)
- Shell (`SMS`), routing, naming, i18n, search, sync: [../docs/rules/navigation-and-shell.md](../docs/rules/navigation-and-shell.md)
- Storage, uploads, Gallery: [../docs/rules/database-and-storage.md](../docs/rules/database-and-storage.md)

## Stack & Commands
- **Stack:** Next.js 16 (App Router), React, TypeScript, Tailwind v4, `next-intl` (`en`/`fa`), shadcn/ui, `@phosphor-icons/react`.
- **Mandatory checks before commit:**
  ```powershell
  npx tsc --noEmit
  node scripts/check-no-json-storage.mjs
  ```
- Enable the local hook once per clone: `git config core.hooksPath .githooks`. Guard also runs in GitHub Actions CI (`ci-cd-docker.yml`).
- **Deploy policy:** Never auto-deploy to production after passing tests. Commit/push to `saeed-jalili`; deploy only on explicit `ship` or release command.

## Frontend Rules
- **Shared-Core first:** Edit shared components/libs/styles in `../shared-core/` first and run `..\scripts\dev\sync-shared-core.ps1 -Verify`.
- **No JSON persistence:** Never write business data via `fs.writeFileSync`/`writeFile`/`appendFileSync` targeting `.json` or commit data `.json` files outside `messages/*.json`, configs, `public/emojibase/`, and `public/mlightcad/fonts/fonts.json`. Persist through backend FastAPI/PostgreSQL APIs.
- **UI non-negotiables:** Reuse `@/components/ui/*` only (no native `<button>`, `<input>`, `<select>`). Use `<Combobox>` exclusively for dropdowns and `@phosphor-icons/react` via `@/components/ui/icons`. Match exact heights across adjacent row controls.
- **Naming & i18n:** Company-specific modules use `ESP <Name>` in EN Title Case; general industry content omits `ESP`; Persian omits `ESP` completely. Verify every new/renamed `labelKey` exists in both `messages/en.json` and `messages/fa.json`.
- **Module shell:** Default to `SMS` (`bg-background` + transparent footer + single `AppHeader` + collapsible `ModuleSidebar` sub-routes + pure opacity fade).
- **Save UX:** Global glassmorphic `top-center` `<Toaster />` + `fetchWithTimeout` + `realtime-sync` (`emitSyncEvent` / `subscribeSyncEvent`).
