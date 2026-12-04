# Space Check progress consistency

The old indicator marked each valid set of saved fields as complete independently of the current route. Consequently, entering Check at Equipment could show completed Room and Access markers. It also appeared on the summary, AI insight and layout subviews because they share `/space-fit`.

`ProgressStepper` now renders one reusable, accessible visual system: numbered current step, checked completed steps, outlined upcoming steps and sequential connectors. `spaceProgressStates` completes only a valid prefix before the current step. Moving backwards makes later steps upcoming again, even if their measurements remain prefilled. Missing prerequisites never create a completed chain.

The internal stepper appears between the workflow header and title only on Equipment, Room, Access and Space Check Results. It is absent from summary/AI/layout views and all other routes. Global journey tabs and bottom navigation remain separate. My Plan's preparation calculation and progressbar are unchanged.

Normal Check navigation starts at Equipment. Home’s Resume plan restores a single-equipment workflow; multi-equipment plans open My Plan so the user can choose the correct equipment context. Explicit per-equipment **Resume space check** links in My Plan use a separate `ruang:space-checkpoint:v1:<id>` local key; malformed checkpoints are ignored and missing prerequisites constrain resumption. Navigation/back/refresh with an explicit step keeps the checkpoint current; measurement edits record the current step. Existing fit drafts and saved-plan keys are unchanged. Switching equipment restores its own data and starts at Equipment.

Saved values are labelled as prefilled rather than used as future-step completion. Changed inputs are labelled as needing recalculation and explicit saving; existing engine-owned live previews and dirty-result warnings remain. Neither progress navigation nor resume saves measurements, changes an AI signature or resets a plan.

Validation: workflow unit coverage for all four states, broken prerequisite chains, invalid confirmations/allowances, checkpoint validation and nonmutation. `scripts/verify-progress.mjs` covers saved/new equipment, normal entry versus explicit resume, back/refresh, editing, live dirty previews, equipment isolation, unrelated-view placement and 320/375/390/430/768/1280px layouts with 44px minimum targets. Test data is synthetic; API requests are blocked. Physical touch/mobile keyboard and AR checks remain manual.

Completed checks: ESLint without warnings, TypeScript, all 95 tests and production build; saved/new-equipment progress and Home/My Plan resume browser checks; Phase 10.2 flow, Phase 10.3 comparison, Phase 9/9.1 report/checklist/viewer regressions, and six mocked AI workflows with partial-response/manual fallback. No paid AI or Hi3D requests were made. Desktop responsive checks are not physical-phone AR verification.
