# Plain-language planning controls

This refinement changes controls and presentation, preserving the deterministic engine, catalogue, AI, GLB/AR assets and saved-plan schema.

- Equipment only / Equipment + extra space map to `basic` / `advanced`. Fresh sessions retain `basic` and `auto`; no extra-space values are prefilled.
- Position A / Position B / Try both directions map to `original` / `rotated` / `auto`. Rotation remains clockwise 90 degrees with existing equipment-relative side mapping.
- Back is stored as `rear`. Friendly purpose labels retain the existing enum values, including `Custom allowance`. Unknown legacy purpose strings remain readable.
- As shown / Folded / Taken apart / Other arrangement retain `assembled` / `folded` / `disassembled` / `custom`. Changing arrangement clears actual transport width and confirmation, without inferring any width.
- “I'm not sure yet” is a UI-only choice. Explicit Save as unfinished & continue stores no configuration/transport width and `confirmed: false`, retaining optional opening/handling measurements. It clears an earlier explicit doorway N/A flag only when saved. It remains pending; no enum/schema migration is required. Selection alone never overwrites saved results.
- Extra-space validation, zero semantics, physical confirmation, range limits and independent per-side review are retained. These are personal planning choices, not accessibility or clinical standards.

Focused verification: `node --conditions=react-server --import tsx --test tests/planning-controls.test.ts tests/workflow.test.ts`, TypeScript, scoped ESLint and one production build. `scripts/verify-simple-planning.mjs` checks the actual native controls, saved values and mobile layout with all API routes blocked. No paid provider or GLB/AR regression calls are needed for this change.
