# Fresh planning sessions

Temporary work used to share persistent browser storage with saved planning data. Space, doorway and comparison forms restored localStorage drafts and saved measurements automatically; selection and journey links also fell back to the first saved equipment. This made a reload or demonstration inherit old inputs.

## Behaviour

- Drafts now live in a module-local, page-lifetime Map. Client-side forward/back, related pages and equipment switches retain active work; reload, a new document/tab or Home → Start planning starts fresh. sessionStorage is not used for these drafts.
- Start planning clears temporary drafts, checkpoints, AI form/result caches and selection context, remounting the active UI so temporary errors, loading, consent, photos and file references reset. It opens Equipment without deleting My Plan.
- Context-free Check/Doorway routes ask the user to choose equipment. Explicit route IDs are respected; neither forms nor the global journey silently choose the first saved item.
- Fresh Space Check uses supplier defaults only, with physical confirmation unchecked. Room inputs and allowances start empty/basic. A stale deep-step URL is clamped to the earliest valid prerequisite and normalized so completing an input does not jump unexpectedly.
- Explicit Resume/Edit links carry `resume=true`. They restore saved facts, not old unsaved localStorage drafts. Home resumes a single saved item at a valid saved step; multi-item plans open My Plan. Within the active workflow, subsequent client navigation retains in-memory drafts.
- AI prompts, photo inputs, consent, completed outputs and source signatures are held in page-lifetime memory for client navigation; reload clears them. Start planning also invalidates pending response publication and clears request-result caches. No automatic AI requests are introduced. Confirmed observations and explicitly saved summaries remain persistent.

## Storage

`ruang:plan:v1` and its existing version-2 migration remain unchanged. Confirmed sizes, selected/preferred equipment, custom definitions/notes, saved space/doorway checks, checklist, preparation and explicitly saved comparison criteria survive refresh and closing the site. `ruang:ai:v1` still contains explicitly saved observations and summaries.

Only obsolete temporary keys are removed, defensively, by enumerating and collecting matching keys before deletion:

- `ruang:fit-draft:v1:<equipmentId>`
- `ruang:doorway-draft:v1:<equipmentId>`
- `ruang:space-checkpoint:v1:<equipmentId>`
- `ruang:comparison-draft:v1`

The same draft names are used only as in-memory keys now; comparison drafts also include their explicit equipment context. No `localStorage.clear()`, broad prefix deletion or sessionStorage-based reload detection. Disabled storage still permits temporary memory work; existing saved-plan warnings remain.

The legacy `objex:active-generation:v1` sessionStorage capability identifies an explicitly submitted generation task, not unsaved planning input. Its recovery/deduplication workflow is retained to avoid accidental resubmission; no paid requests or generation backend changes were made.

## Reset utility

My Plan → Start over / reset saved plan opens a small utility with a precise deletion notice and a final browser confirmation. Cancel leaves saved data unchanged. Reset clears planning selections, catalogue measurements/checks, shared criteria, preference and preparation progress. Custom equipment definitions, notes and their measurements/doorway records are retained unless explicitly included. Saved AI notes/summaries are independently opt-in for deletion; retained summaries may become outdated. Unrelated browser data is untouched. This is distinct from non-destructive Start planning.

## Verification

Run `npm test`, `npm run lint`, `npm run typecheck`, `npm run build`. `scripts/verify-fresh-session.mjs` covers obsolete-key cleanup, reload/deep-step clearing, internal navigation, per-product isolation, supplier defaults, explicit saved resume, no implicit selection, doorway/comparison lifetimes, AI consent/prompt lifetime, saved data after reopening, reset cancellation/confirmation and custom/AI opt-ins, mobile overflow, and the unchanged catalogue GLB/fixed-scale AR configuration. API traffic is blocked in this browser test. Native-device AR rendering is outside this state-management change and still requires the documented physical tests.
