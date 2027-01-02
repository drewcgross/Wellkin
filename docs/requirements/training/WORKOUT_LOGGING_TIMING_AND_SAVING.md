# Wellkin — Workout Logging: timing, saving and review

Part of the [Workout Logging requirements](WORKOUT_LOGGING_REQUIREMENTS.md).

## WT-8. Timing, recovery and progression

### WT-8a. Recovery

- Confirming the relevant set or round automatically starts prescribed recovery between sets or rounds. Respect the accepted meaning of per-set recovery where present. Do not automatically insert recovery after the final set or round; a standalone rest or other explicit step may prescribe additional recovery.
- Support fixed, ranged and unspecified recovery. A prescribed duration is a target, not evidence that actual recovery lasted that long.
- Make recovery extendable, shorten-able or terminable early. Allow actual recovery beyond its target. On expiration, provide a cue and make the next task ready; do not assert that the next untimed activity has begun.
- For duration ranges, make the bounds meaningful rather than silently reducing them to an arbitrary fixed duration. The proposed interaction is a cue at the lower and upper bounds; validate exact behavior in design.
- For unspecified recovery do not fabricate a countdown target. Evaluate count-up behavior when applicable.
- Explicit active recovery is an exercise. Preserve its actual recording requirements rather than treating all recovery as passive rest.

### WT-8b. Timed activities and automatic progression

Support count-up and countdown for relevant activity, hold, rest and interval timing, including open-ended activities and target-duration holds.

Support two execution behaviors:

- **Guided:** Give timing cues, surface the upcoming activity and allow manual confirmation/advance.
- **Continuous timed execution:** Automatically progress within an intentionally timed sequence, such as a prescribed HIIT or run/walk interval series, with manual override.

Timer-controlled progression is not a universal consequence of a duration field. Distinguish a duration used as a target from one explicitly controlling the sequence.

| Example | Expected interaction |
|---|---|
| Consecutive fixed-time HIIT or run/walk intervals | Automatically progress when continuous timed execution applies. |
| Standalone timed hold | Signal target reached; permit extension or manual advance. |
| Timed hold followed by untimed lunges | Make lunges ready; do not automatically start or confirm their performance. |
| Recovery followed by a repetition-based set | Cue readiness; user controls commencement/completion. |
| Open-ended, untimed or distance-target activity without a reliable stop signal | Manual progression. |

- Preserve manual override, skip, early completion and pause. Do not automatically complete the entire workout simply because a timer expires.
- Provide appropriate timing cues without requiring the user to watch the screen. Investigate audio, visual and optional vibration behavior subject to platform and accessibility limitations.
- Timer-derived events and user-confirmed performance are distinct. The passage of time may establish a timer observation or scheduled progression but does not prove an activity was actually performed as prescribed.
- A series-level continuous execution setting is the preferred candidate for exploration, rather than a mandatory additional control on every exercise. Confirm configuration ownership, default patterns and mixed or variable-duration behavior during design. Do not introduce a general stopping-condition language.

### WT-8c. Pause and workout duration

- Distinguish elapsed time (wall time from start to stop), paused time and workout duration (recording time excluding explicit pauses).
- Normal rest, recovery and transitions while recording is running are part of workout duration. Do not silently pause because the user navigates away or locks the screen.
- Pausing explicitly suspends overall recording time, active activity/recovery timing and automatic progression. Resuming continues from the paused timing state.
- Users may record a reason or note for a break; do not make a reason mandatory.
- Example: 65 minutes elapsed with 10 minutes explicitly paused yields 55 minutes workout duration. Do not call this moving time.
- For retrospective recordings, allow actual known duration without requiring fabricated start/stop, pause or timer events.

### WT-8d. Durable timing and platform limitations

The underlying recorded timing state, not a UI countdown, is authoritative. Persist sufficient start, stop, pause/resume and target/transition context to reconstruct elapsed time without relying on per-second UI callbacks or writes. The exact representation is an engineering decision subject to existing architecture and validation.

- Navigating within the app, temporarily losing connectivity, refreshing or suspending/locking the device must not implicitly stop an active timer or lose its recorded basis. Reconstruct correct state when the user returns.
- Validate clock adjustments, duplicate events, timing races, interrupted persistence and resumption. Distinguish known timing information from unknown or inferred real-world activity.
- Browser suspension/throttling can delay execution or alerts; a web application cannot guarantee exact background callbacks, audio or notifications. Recover deterministically rather than inventing activity. For an intentionally continuous sequence, recover known scheduled boundaries only until a manual/ambiguous boundary; never assume the user performed those activities.
- Evaluate an optional keep-screen-awake capability using available platform support, with appropriate fallback. Correct timing must not depend on it.
- Investigate platform behavior on representative mobile browsers; distinguish reliable elapsed-time reconstruction from best-effort real-time notification behavior.

## WT-9. Incremental persistence and concurrent use

Inherit Training W-4 durability requirements.

- Save progress incrementally without obstructing live recording. Set/activity confirmation and meaningful modifications are durability checkpoints; evaluate finer checkpoints for unconfirmed input and timer state.
- Preserve unfinished sessions, locally pending changes and recoverable input across interruptions as platform storage permits. Distinguish saved, saving, unsynchronized and failed states without requiring repeated manual save.
- Support temporary connectivity loss and retry safely. Prevent duplicate workout records, duplicated set confirmations and silent competing updates. Full offline-first operation of the Training module is not required.
- Protect concurrent session updates (including on multiple tabs/devices) and enforce one actively running live workout per user. Surface conflicts or unsynchronized uncertainty honestly; reconcile through existing mechanisms rather than last-write-wins assumptions.
- Explicit discard is distinct from completing a partial session. Respect existing confirmation and lifecycle practices.
- Retain only authorized user data; local retention must respect privacy and existing account/session conventions. Do not display another user's retained session or data.
- Reuse existing save, validation, loading, error and conflict standards. Investigate existing support before introducing additional infrastructure.

## WT-10. Finish, review and correction

- Provide a concise finish/review experience that communicates recorded performance, relevant duration, optional notes and deviations while allowing completion of partial work.
- Make recorded sessions retrievable through sufficient recent/history access to resume unfinished sessions and review completed recordings. Full Training Overview, advanced History filters, dashboards and progress analytics remain downstream.
- Review the ordered actual activities, applicable values, timing, skipped/unrecorded distinctions, relevant prescriptions and optional observations. Do not require a user to enter every missing value at finish.
- Allow authorized post-session corrections, including date/time, duration, actual values, notes and applicable activity details. Recalculate affected derived summaries and preserve the original prescription and historical meaning. Do not invent timing provenance for manual corrections.
- Preserve facts independently of future routine, exercise or plan revision/retirement using existing as-of/history conventions and the correct adopted definition context. Investigate existing support and retrieval cost; do not prescribe a snapshot or new versioning system in advance.
- Clearly distinguish a session's status, recorded completion, and any actual performance. No automatic assessment of success, readiness, fatigue or training adequacy.

## WT-11. Application integration, mobile and privacy

- Complete the previously agreed shared responsive app-frame enhancement before live workout recording. Do not create a module-specific workaround for the navigation/header consuming scarce phone width.
- Live recording is mobile-first. Reuse the Focused task pattern, existing exercise preview, libraries, controls and relevant design system components. Adapt to context rather than reproduce the routine editor as the tracker.
- Validate readable current-task hierarchy, touch targets, keyboard access, visible focus, field labels/units, contrast, long names, small viewports and reliable access to pause/finish or other primary controls. Avoid obstructing the active task with save footers, overlays or nested scroll areas.
- Timer cues and progress cannot rely on color or sound alone. Consider assistive technologies without generating disruptive repeated announcements.
- Apply existing Training authorization, private data ownership, localization/copy and shared unit/time standards. No public sharing or new agent access model. Training records and personal exercise/equipment details remain private.
- Keep navigation limited to functioning capabilities; no inactive links or empty future module areas.
- Workout Logging does not depend on active use of Biometrics, Goals or Plans.
