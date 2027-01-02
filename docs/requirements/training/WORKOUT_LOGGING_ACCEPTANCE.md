# Wellkin — Workout Logging acceptance

Part of the [Workout Logging requirements](WORKOUT_LOGGING_REQUIREMENTS.md), with [timing, saving and review](WORKOUT_LOGGING_TIMING_AND_SAVING.md).

## 3. Validation scenarios

These scenarios are a traceable validation baseline for research, interaction design, visual references, prototypes and implementation acceptance. They are not yet fully enumerated tests. Add concrete fixtures, expected results, failure cases and viewport/state coverage during exploration. Representative coverage is more important than a large seed catalogue.

| ID | Scenario | Expected coverage | Requirements |
|---|---|---|---|
| WT-V01 | Follow a prescribed strength workout | Straight-through progression; warm-up/working sets; reps, load, RIR; optional historical defaults; automatic recovery and no extra final recovery. | WT-2, 4, 5, 8 |
| WT-V02 | Perform a superset with varying rounds | Ordered nested activities; round-specific prescriptions where supported; one recovery per prescribed boundary; corrections without corrupting other rounds. | WT-2, 4, 5, 7, 8 |
| WT-V03 | Perform a HIIT workout | Continuous fixed-time work/rest progression, manual override, pause and resume. | WT-4, 8 |
| WT-V04 | Perform run/walk intervals | Alternating timed activities, auto-transition, active recovery represented as exercise, manual boundary. | WT-4, 5, 8 |
| WT-V05 | Perform a distance-based workout | Distance, pace/speed, duration; appropriate units/derivation; no automatic completion from a target alone. | WT-5, 8 |
| WT-V06 | Perform a mobility routine | Timed holds, each-side semantics, instructions, optional values, transition from timed to untimed activity. | WT-4, 5, 8 |
| WT-V07 | Perform mixed conditioning | Multiple applicable field types in one workout, no universal strength form; equipment and distinct resistance semantics. | WT-3, 4, 5, 6 |
| WT-V08 | Prepare and modify a planned workout | Optional drill-down, equipment mismatch, explicit replacement at same position including within series, compatible target acceptance, original prescription retained. Use a session-specific fixture without implementing Plans. | WT-2, 3, 7 |
| WT-V09 | Start an unstructured workout | Add and record exercises incrementally; completion or summary-only recording without a routine. | WT-1, 4, 5, 7 |
| WT-V10 | Deviate during execution | Skip, replace, remove, add, reorder and adjust upcoming activities; preserve prior actuals and correct progression. | WT-4, 7, 9 |
| WT-V11 | Enter a workout retrospectively | Date/known duration, summary or detailed recording, no synthetic live timeline, unknown values retained. | WT-1, 5, 8, 10 |
| WT-V12 | Interrupt and resume a workout | Explicit pause, resume and reconstruction; recovery/activity timer pauses; elapsed and workout duration differ correctly. | WT-1, 8, 9 |
| WT-V13 | Finish a partial workout | Finish without mandatory missing data; skipped, unrecorded and completed remain distinct; review. | WT-1, 4, 10 |
| WT-V14 | Maintain multiple unfinished records | One active live workout, explicit pause/finish to switch, retrospective entry while unfinished records exist, no unintended finalization. | WT-1, 9 |
| WT-V15 | Change recording detail during a session | Summary, standard and detailed; preference; no lost data; explicit distinction between completion-only and confirmed values. | WT-5, 6 |
| WT-V16 | Continue timing while screen locked or browser suspended | Timestamp-based restoration after navigation/reload/lock; distinguish reliable elapsed-time reconstruction from delayed cues or uncertain performed activity. | WT-8, 9, 11 |
| WT-V17 | Correct an earlier recording | Edit prior set or post-workout details, update derivations without rewriting original targets or disturbing remaining work. | WT-4, 5, 10 |
| WT-V18 | Review a workout after definition revision or retirement | Correct as-of prescription and recording semantics; accessible retired references; no silent reinterpretation. | WT-2, 10 |
| WT-V19 | Recover from temporary connectivity loss | Preserve pending confirmation/timing; retry and reconcile without duplicate records or silent data loss; visible sync status. | WT-8, 9 |
| WT-V20 | Validate controls and authorization across state/viewport changes | Narrow/desktop layouts, long names, applicable optional fields, keyboard/focus, invalid values, inaccessible records, account switch, errors and empty states. | WT-5, 6, 9, 11 |

Additional cross-cutting cases: no comparable performance, missing targets, explicit zero, incompatible historical values, mixed units, range bounds, single and final sets, unspecified recovery, exercise retired during an unfinished session, interruption immediately after confirmation, simultaneous update, correction after timer expiry, and long or incomplete routines. Test a simple untimed recreational activity as well as dense structured workouts.

## 4. Research and unresolved design questions

The following are fog or implementation/design decisions to resolve through targeted research, repo investigation and user review. They are not permission to broaden scope or a reason to drop established behavior.

- **Completeness of recording:** Inventory every actually supported field, recording scope, movement/load meaning and applicable combination in Exercise Library and Routines. Research strength, endurance, intervals, mobility and general activity trackers for missing cases. Determine distance/pace/speed/time representation, range inputs, derivation and unit preferences.
- **Compatibility with existing routines:** Earlier Routines requirements originally deferred round overrides and described common between-set recovery; later accepted manual references include named series, varied rounds and recovery after individual sets. Verify the current accepted repo/model and any superseding decisions; record and resolve discrepancies explicitly. Do not infer new persistence semantics from a screenshot or silently remove these cases from validation.
- **Prior performance and prefill:** How to select and match comparable history (occurrence, set number, warm-up/working, repeated rounds, changed prescriptions and units), when to resolve defaults, and how to make provenance clear without duplicating the UI. Plan integration is a boundary, not a scheduling implementation.
- **Execution:** Determine the exact progression/state transition model and how to surface step context, full-workout drill-out, previous performance, instructions, exercise preview and adjustment affordances with low interaction cost.
- **Timer UX:** Establish precise start/stop and confirmation behavior, recovery ranges/cues, unspecified recovery, standalone timed targets, continuous series defaults, variable or mixed activities, pause and override. Validate actual versus scheduled progression after suspension.
- **Recording detail:** Determine standard versus detailed fields by exercise type, preference scope, how to confirm values or completion alone, and how to surface optional notes and observations.
- **Lifecycle/durability:** Establish pre-start persistence, lifecycle transitions, correction and removal of already-recorded steps, conflict handling, local pending data, clock behavior and browser capabilities. Verify existing history/as-of and authorization support.
- **Review:** Determine the minimum historical access, completion summary, partial recording feedback and meaningful derived summaries necessary for this capability without designing the full Training Overview and History.
- **Accessibility/mobile:** Validate interaction overhead during active movement and recovery, small screen layouts, device locking, sound/visual cue behavior, and how the shared responsive app frame supports focused execution.

### Research approach

Review mature trackers as behavioral references rather than visual templates. Initial discussion identified Garmin (current-step workflow, timed intervals, pauses), OpenGym (guided sessions and configurable detail), Hevy (set logging, previous performance and recovery) and Jefit (optional timed progression). Expand to endurance, mobility and general activity tools where useful; TrainingPeaks is a relevant structured-workout reference. Evaluate actual interaction scenarios where possible, distinguishing documented behavior from observed testing.

Record findings, gaps, source references, implications, proposed decisions and any scope changes. Reuse Wellkin's own components, tokens, diagrams and visual language; third-party research does not authorize reuse of proprietary assets or code.

Technical reference starting points from the discussion:
- [Garmin Connect time, pace and speed measurement definitions](https://support.garmin.com/en-IN/?faq=k5TPjwyAWi5f4hnObUAVf7): elapsed time versus recording time.
- [OpenGym project](https://github.com/DuarteSantos8/openGym).
- [Hevy workout logger](https://www.hevyapp.com/use-cases/workout-logger/).
- [TrainingPeaks structured workout builder](https://help.trainingpeaks.com/hc/en-us/articles/235164967-Structured-Workout-Builder).
- [MDN Page Visibility API](https://developer.mozilla.org/en-US/docs/Web/API/Page_Visibility_API): inactive-tab throttling and limitations.
- [MDN WakeLock API](https://developer.mozilla.org/en-US/docs/Web/API/WakeLock): optional keep-screen-awake behavior.

## 5. Exploration, design and implementation gates

Use the following sequencing within Wayfinder. The intent is to prevent avoidable foundational requirements changes after visual composition has been established, not eliminate iteration.

1. **Baseline requirements:** This document.
2. **Completeness research:** Validate existing domain support and compare representative workflows. Record discoveries and outstanding decisions.
3. **Consolidation:** Review research with the user; resolve material product decisions, clarify scope and update requirements/scenario coverage before visual design.
4. **Interaction design and state inventory:** Establish what the user must see, do and understand at each point in a workout. Map the entry paths, progression, navigation, edits, interruptions, recovery, retrospective entry and finish/review. Produce field and state inventories, including awkward/exceptional states; trace them to requirements and scenarios.
5. **Visual design:** Establish desktop and mobile visual references using Wellkin's actual design system, established composition patterns and copy glossary. Design the current-task experience and drill-out states rather than porting the editor. User reviews and approves the visual direction before production implementation.
6. **Visual prototype and validation:** Exercise the representative flows and compare actual renders to approved references at matched viewports and states. Include simple and detailed views, varied field types, set/round progression, long content, timer/recovery and error/interruption states. Verify hierarchy, alignment, density, typography, action placement and field/state coverage, not just component existence or green/white palette. Raise conflicts between existing components, requirements and the approved composition instead of silently substituting an alternative.
7. **Implementation:** Build against the accepted requirements, interaction behavior and visual references, using the repo as source of truth. Add or update relevant Storybook stories and existing automated checks. A visual-first design tool or synced design system can be evaluated; no particular vendor is a product requirement.
8. **Acceptance validation:** Review functional scenario evidence and actual screenshot/storybook comparisons at representative mobile/tablet/desktop widths. Record material gaps, deviations, decisions and exceptions. Functional test success alone does not establish visual acceptance.

New discoveries can reopen earlier decisions with explicit review. Avoid silently changing scope or treating mockups as suggestions that can be independently re-composed by an implementation agent.

## 6. Deferred scope and completion

Outside this capability: Plans and Plan Execution scheduling/management; comprehensive Training Overview and History; Goals and cross-domain check-in orchestration; device imports/wearable/GPS integration; automatic activity measurement beyond supported local timers; automatic coaching, progression or substitutions; readiness/fatigue scoring; medical assessment; public sharing; advanced analytics; unrestricted nested series; arbitrary recording fields; full offline-first catalogue/app operation; generic timer/tool platform.

Future agents may consume authorized historical context and supply new session targets. This is a design constraint on provenance and authority, not an agent implementation deliverable. Automatic time-driven execution is distinct from automatic training progression.

Workout Logging is complete when:

- The user has accepted the researched requirements, interaction design and visual references, including any documented scope changes.
- A user can prepare and record structured and unstructured workouts live or retrospectively, make intentional changes, pause/resume, finish partial work, retrieve and correct records with historical meaning intact.
- Representative validation scenarios pass, including timers, mobile app frame, durability, privacy, conflict and applicable field coverage.
- Functional checks and visual acceptance evidence meet existing standards; material deviations are explicitly reviewed.
- Relevant module documentation, UI stories and Wayfinder decisions are updated; downstream capabilities remain clearly bounded.

Do not claim that a capability is implemented, verified or visually accepted solely because it is represented in this document.
