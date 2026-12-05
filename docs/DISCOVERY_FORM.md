# Equipment discovery form

The shared Find equipment with AI accordion retains its original heading, icon,
colours and accessibility text scaling. The form has one needs/activities text
area, optional multi-select equipment chips and an optional room selector.
Hospital bed, Home mobility and Bathroom support example chips populate the
existing prompts and synchronise category/room selection without submitting.
Rent/purchase and RM budget remain optional under Budget & preferences.

The combined description is sent as `text`; the existing required `activity`
string is empty because there is no separate activity field. No user content is
fabricated or duplicated. Unspecified room/budget are omitted and the existing
Not decided preference is retained. Request schemas, backend validation, intent
inference/conflicts, recommendation filtering and result actions are unchanged.

One explicit external-AI consent checkbox and a short privacy reminder precede
the full-width Find equipment button. The shared limitation notice remains.
No automatic submissions, retries or extra AI calls are introduced.

Validation: `tests/discovery-intent.test.ts` and `scripts/verify-discovery.mjs`
cover optional-field submission, payload mapping, consent, budget/intent
validation, multi-select, example prompts, filtered results and A/A+/A++ layouts
at 320/390/1280 px. Browser AI responses are intercepted fixtures, never paid calls.
