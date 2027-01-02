# Wellkin — Workout Logging: timing, saving and review

Part of the [Workout Logging requirements](WORKOUT_LOGGING_REQUIREMENTS.md).

## WT-8. Timing, recovery and progression

### WT-8a. Recovery

- Confirming the relevant set or round automatically starts prescribed recovery between sets or rounds. Respect the accepted meaning of per-set recovery where present. Do not automatically insert recovery after the final set or round; a standalone rest or other explicit step may prescribe additional recovery.
- Support fixed, ranged and unspecified recovery. A prescribed duration is a target, not evidence that actual recovery lasted that long.
- Make recovery extendable, shorten-able or terminable early. Allow actual recovery beyond its target. On expiration, provide a cue and make the next task ready; do not assert that the next untimed activity has begun.
- For duration ranges, make the bounds meaningful rather than silently reducing them to an arbitrary fixed duration. The proposed interaction is a cue at the lower and upper bounds; validate exact behavior in design.
- For unspecified recovery, count up; never fabricate a countdown target.
- Confirming several sets in quick succession is catching up: don't start a recovery for each.
- Explicit active recovery is an exercise. Preserve its actual recording requirements rather than treating all recovery as passive rest.

### WT-8b. Timed activities and automatic progression

Support count-up and countdown for relevant activity, hold, rest and interval timing, including open-ended activities and target-duration holds. Give a get-ready count before a timed hold, and keep time held past its target.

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
- Provide on-screen timing cues, with sound as best effort while the app is on screen. No push notifications, so a locked phone gives no cue. Cues never rely on vibration, which iPhone browsers lack.
- Timer-derived events and user-confirmed performance are distinct. The passage of time may establish a timer observation or scheduled progression but does not prove an activity was actually performed as prescribed.
- Continuous timing is a setting of the series, added to Routines with the clock formats (WT-12). Do not introduce a general stopping-condition language.

### WT-8c. Pause and workout duration

- Distinguish elapsed time (wall time from start to stop), paused time and workout duration (recording time excluding explicit pauses).
- Normal rest, recovery and transitions while recording is running are part of workout duration. Do not silently pause because the user navigates away or locks the screen.
- Pausing explicitly suspends overall recording time, active activity/recovery timing and automatic progression. Resuming continues from the paused timing state.
- Pausing never asks for a reason.
- Example: 65 minutes elapsed with 10 minutes explicitly paused yields 55 minutes workout duration. Do not call this moving time.
- For retrospective recordings, allow actual known duration without requiring fabricated start/stop, pause or timer events.

### WT-8d. Durable timing and platform limitations

The underlying recorded timing state, not a UI countdown, is authoritative. Persist sufficient start, stop, pause/resume and target/transition context to reconstruct elapsed time without relying on per-second UI callbacks or writes. The exact representation is an engineering decision subject to existing architecture and validation.

- Navigating within the app, temporarily losing connectivity, refreshing or suspending/locking the device must not implicitly stop an active timer or lose its recorded basis. Reconstruct correct state when the user returns.
- Validate clock adjustments, duplicate events, timing races, interrupted persistence and resumption. Distinguish known timing information from unknown or inferred real-world activity.
- Browser suspension/throttling can delay execution or alerts; a web application cannot guarantee exact background callbacks, audio or notifications. Recover deterministically rather than inventing activity. For an intentionally continuous sequence, recover known scheduled boundaries only until a manual/ambiguous boundary; never assume the user performed those activities.
- Keep the screen awake where the platform allows, and stop doing so once the workout has been inactive for a while. Correct timing must not depend on it.
- Investigate platform behavior on representative mobile browsers; distinguish reliable elapsed-time reconstruction from best-effort real-time notification behavior.

## WT-9. Incremental persistence and concurrent use

Inherit Training W-4 durability requirements.

- Save progress incrementally without obstructing live recording. Set/activity confirmation and meaningful modifications are durability checkpoints; evaluate finer checkpoints for unconfirmed input and timer state.
- Preserve unfinished workouts, locally pending changes and recoverable input across interruptions as platform storage permits. Distinguish saved, saving, unsynchronized and failed states without requiring repeated manual save.
- Unsaved changes stay on the phone and send when signal returns, without duplicate workouts or confirmations. Show a quiet "not saved yet" status at first; if it lasts, or the user finishes, leaves or signs out, warn them to keep Wellkin open until it saves. Design settles the timing and wording.
- Reloading without signal is not supported; recording resumes once signal is back. Full offline-first operation is not required.
- Protect concurrent workout updates (including on multiple tabs/devices) and enforce one unfinished live workout per user (WT-1). Surface conflicts or unsynchronized uncertainty honestly; reconcile through existing mechanisms rather than last-write-wins assumptions.
- Explicit discard is distinct from completing a partial workout. Respect existing confirmation and lifecycle practices.
- Retain only authorized user data; local retention must respect privacy and existing account/session conventions. Do not display another user's retained workout or data.
- Reuse existing save, validation, loading, error and conflict standards. Investigate existing support before introducing additional infrastructure.

## WT-10. Finish, review and correction

- Provide a concise finish/review experience that communicates recorded performance, relevant duration, optional notes and deviations while allowing completion of partial work.
- Provide a minimal list and detail of past workouts, to resume the unfinished one and review finished ones. Full Training Overview, advanced History filters, dashboards and progress analytics remain downstream.
- Finish suggests the last recorded activity as the end time; the user can change it. A confirmation time shows when a set was confirmed, not when it was done.
- When sets were done without values, the summary notes that some details may be missing. This is guidance and never blocks finishing.
- A finished workout can be deleted after a confirmation, by the standard soft delete.
- Review the ordered actual activities, applicable values, timing, skipped/unrecorded distinctions, relevant prescriptions and optional observations. Do not require a user to enter every missing value at finish.
- Allow authorized post-workout corrections, including date/time, duration, actual values, notes and applicable activity details. Recalculate affected derived summaries and preserve the original prescription and historical meaning. Do not invent timing provenance for manual corrections.
- Preserve facts independently of future routine, exercise or plan revision/retirement using existing as-of/history conventions and the correct adopted definition context. Investigate existing support and retrieval cost; do not prescribe a snapshot or new versioning system in advance.
- Clearly distinguish a workout's status, recorded completion, and any actual performance. No automatic assessment of success, readiness, fatigue or training adequacy.

## WT-11. Application integration, mobile and privacy

- The app frame on narrow screens ([#310](https://github.com/drewcgross/Wellkin/issues/310)) is specified, built and accepted on its own before Workout Logging is built. Do not create a module-specific workaround.
- Support adding Wellkin to the home screen with an icon and name, without prompting for it.
- Live recording is mobile-first. Reuse the Focused task pattern, existing exercise preview, libraries, controls and relevant design system components. Adapt to context rather than reproduce the routine editor as the tracker.
- Validate readable current-task hierarchy, touch targets, keyboard access, visible focus, field labels/units, contrast, long names, small viewports and reliable access to pause/finish or other primary controls. Avoid obstructing the active task with save footers, overlays or nested scroll areas.
- Timer cues and progress cannot rely on color or sound alone. Consider assistive technologies without generating disruptive repeated announcements.
- Apply existing Training authorization, private data ownership, localization/copy and shared unit/time standards. No public sharing or new agent access model. Training records and personal exercise/equipment details remain private.
- Keep navigation limited to functioning capabilities; no inactive links or empty future module areas.
- Workout Logging does not depend on active use of Biometrics, Goals or Plans.
