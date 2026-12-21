# Wellkin — Training module foundation requirements

Status: Agreed product and architectural baseline for initial exploration (2026-12-21).

Parent: [Training module requirements](TRAINING_REQUIREMENTS.md). Next capability: [Exercise Library requirements](EXERCISE_LIBRARY_REQUIREMENTS.md). Related, non-implementation concept notes: [Tools and composed experiences](TOOLS_CONCEPT_NOTES.md).

## 1. Objective and exploration boundaries

Establish the minimum foundation needed to implement the Training module and its first capability, the Exercise Library. Training is a physical activity and training management domain, not a weightlifting tracker with other activities treated as exceptions.

Use the existing Wellkin architecture, engineering standards, authorization model, composition and behavior guides, copy guidance, and conventions. Investigate how the existing modules satisfy these requirements before proposing new infrastructure. Requirements describe responsibilities, invariants and observable outcomes, not a prescribed schema, API, package hierarchy or component design.

Use one continuous /wayfinder exploration for Training. The high-level Training requirements describe our intended destination and known constraints; they do not resolve downstream design.

| Area | Exploration state |
|---|---|
| Training module boundaries and foundation | Current exploration |
| Exercise Library, including equipment availability | Detailed requirements established; next capability |
| Routines | Fog |
| Workout Logging | Fog |
| Plans and Plan Execution | Fog |
| Overview and History | Fog |
| Training integration with Goals and Home | Fog |

Complete, review and accept each preceding capability before elaborating detailed requirements for the next. Preserve awareness of known downstream needs without designing or implementing the remaining capabilities now. Findings may justify revisiting earlier decisions or changing the sequence; raise material trade-offs rather than silently changing scope.

Fog is intended or anticipated territory that has not yet been sufficiently explored. It is not the same as consciously deferred scope or an implementation commitment. Public sharing, agent integration and wearable integrations are outside the foundation scope.

## TF-1. Domain ownership and integration

Training owns the knowledge, prescriptions, scheduling and records associated with physical activity. Ownership applies to the domain as a whole; the initial foundation does not implement all these capabilities.

| Information or responsibility | Owner |
|---|---|
| Exercises, classifications, anatomy and exercise reference content | Training |
| Functional exercise equipment catalogue and personal equipment availability | Training |
| Exercise-specific recording semantics | Training |
| Routines, plans, personal plan executions and scheduled workouts | Training |
| Actual workout sessions, exercise performance and contextual observations | Training |
| General biometric readings and observations | Biometrics |
| User-defined goals, regardless of their subject | Goals |
| Identity, general preferences and shared infrastructure | Core, under existing ownership conventions |
| Application wording | Content management |
| Existing Biometrics check-ins and tracking groups | Biometrics for now; cross-domain ownership is fog |

The meaning and context of an observation determine its owner, not merely its value type. For example, average heart rate during a run, soreness before a workout and the repetitions performed in a strength set belong to Training in their activity context. Resting heart rate collected as a general daily measurement, a periodic fitness assessment or a general soreness observation may belong to Biometrics. Similar labels or units do not make these records interchangeable.

- Do not automatically propagate, duplicate or synchronize contextual observations between Training and Biometrics. Cross-domain retrieval, explicit recording of a separate observation and domain-derived information may be evaluated when a concrete use case emerges. Favor consuming authoritative data through existing module boundaries over duplicating it.
- Goals continues to own goals. Explore support for Training-derived information after Training has working capabilities and relevant records; decide whether additional research or implementation is warranted then.
- Retain the existing check-in and tracking-group behavior. Cross-domain check-in orchestration, ownership and presentation are fog; do not create a shared check-in framework or move the existing experience as part of the foundation.
- Training owns equipment availability rather than introducing a general personal inventory domain.
- Training's fundamental capabilities are usable without requiring the user to actively use Biometrics, Goals or another wellness module. This is a user-experience and dependency principle, not a prohibition on authorized cross-module references or enrichment. The user's choice of interaction surfaces does not constrain legitimate cooperation between modules.
- Follow established module boundaries, public interfaces, ownership and authorization practices. Do not introduce a cross-domain data layer or speculative service abstractions.

## TF-2. System knowledge, personal definitions and localization

Training owns its system-maintained catalogue and personal definitions. The Exercise Library will establish the first concrete implementation.

- Users may use accessible system definitions and create independent private definitions or copies. Users cannot alter the shared system version. Changes to the source of a copy do not silently change the copy.
- Authorized administrators maintain and retire system definitions through Training-specific administration. System catalogue data is domain knowledge, not site copy. Personal definitions and media remain private under the existing authorization model; public user sharing is out of scope.
- Content Studio owns application wording (e.g., page headings, navigation labels, instructions for using the application and error messages). It does not own enumerated domain data such as exercise names, exercise descriptions, muscle groups or equipment definitions.
- Domain knowledge may eventually require localized representations. Keep identities independent of display names and language. Ownership of translated domain knowledge remains with its domain; user-authored content is not implicitly translated or replaced. Do not introduce a localization service, translation workflow, multilingual catalogue implementation or new Content Studio capability now.

Administration of the Exercise Library itself belongs to that capability, not to the foundation issue. Establish any necessary participation in the existing administration architecture without creating empty administrative experiences.

## TF-3. Shared units and domain semantics

Reuse existing Core unit definitions, conversion and formatting capabilities, date and time conventions, and user preferences. Extend them only where an actual Training requirement demonstrates a gap.

Training owns the meanings and validation of exercise recording characteristics (e.g., repetitions, assistance, added resistance, duration, distance, perceived exertion). The same unit does not imply the same measurement meaning. Do not create a universal measurement framework, force Training records into Biometrics, or preemptively implement all units or recording fields. Establish the required catalogue within Exercise Library work.

## TF-4. Identity, lifecycle and historical meaning

- Assign stable, unique identities to Training definitions using existing database standards. Do not use display names as identifiers or foreign references.
- Follow Wellkin's existing soft-delete and trigger-based database history standards. Authorized retirement must not remove or invalidate existing historical references. Retired definitions are not offered for new use by default.
- Administrators decide whether a change is an update to an existing system exercise or the creation of a distinct exercise. Do not introduce automated change classification or additional identity/versioning machinery without a demonstrated need.
- Historical records and adopted prescriptions must retain their point-in-time meaning. A later edit, retirement or deletion must not silently reinterpret a recorded value or existing prescription.
- Use retrieve-as-of semantics, backed by properly maintained database history. Verify the existing history capabilities and identify any gaps as Exercise Library implementation requires. A stable ID and applicable historical context must allow retrieval of the relevant definition rather than always resolving to the current one.
- Preserve the distinction between definitions, intended prescriptions and actual performance. The relevant as-of context for an adopted prescription may differ from the date on which its workout was performed. For a plan adopted before a definition changes and performed afterward, historical retrieval must not simply assume the performance date determines the adopted definition.

Audit history alone does not prove that historical references are interpreted correctly. The Exercise Library should verify that definition retrieval remains accurate across updates and retirement. Determine the concrete retrieval interface and reference context when needed. Do not predesign routine/plan adoption, future prescription revision, exercise substitution, or workout persistence in this foundation. These behaviors remain fog under the high-level Training requirements.

## TF-5. Application integration

- Register Training as a first-class module in the existing Wellkin application frame, routing, navigation, authorization and content ownership conventions. Use existing composition and behavior patterns rather than introducing a separate module shell.
- Use "Training" for the module and retain "workout" for an individual planned or performed activity/session. Extend the existing glossary and application copy as necessary.
- The Exercise Library is the initial Training destination once available. Establish only links and routes needed by working functionality. Do not add inactive tabs, placeholders for future capabilities, or an empty Overview page. The precise initial navigation and icon follow existing design conventions; future tab navigation is fog.
- Do not prescribe a Training card, widget or summary on Home at this stage. Its presentation and value will be evaluated with real user workflows and data.
- The first capability must support existing responsive patterns, including phone layouts. The more substantial shared mobile app-frame enhancement remains a prerequisite for live Workout Logging, not the Exercise Library foundation.
- Participate in the existing error, loading, empty, interaction and accessibility patterns. Avoid a Training-specific workaround for general app-frame or state-handling problems.

## TF-6. Privacy and authorization

Inherit Wellkin's existing authorization, privacy and lifecycle practices. System definitions are available to authorized users; administration requires existing administrative authority. Private definitions, equipment availability, reference media, observations and activity records are private to their owner and explicitly authorized access.

No new Training-specific authorization model has been identified. Enforce ownership and authorization at the existing trust boundaries. Do not implement new sharing mechanisms, agent-specific interfaces, or wearable ingestion as foundation work.

## TF-7. Tools and experience augmentation

Modules may expose tools that provide convenient, task-oriented interactions with their capabilities. A tool can depend on a module, but the module's fundamental capability must not depend on an optional tool. Tools do not create independent authoritative copies of domain information. Module ownership does not prescribe where tools are discovered or presented.

For example, a future timing tool may support live workout recording and may also be useful independently. This does not make the ability to record a workout optional or require a generic tool platform.

The agreed broader principles and open questions are recorded in [Tools and composed experiences](TOOLS_CONCEPT_NOTES.md). No tool registration framework, shared timer service, widget infrastructure, tool launcher, customization UI or cross-domain experience orchestration is a foundation deliverable.

## 2. Foundation delivery scope

Investigate the existing codebase first. Identify the smallest changes necessary to establish:

- Module registration, ownership and permitted dependencies.
- Participation in existing routing, navigation, application wording and authorization conventions.
- Appropriate module-level documentation and terminology.
- A coherent starting point for the Exercise Library, without building its catalogue, data model, detailed interfaces or features ahead of its exploration.
- Validation through the existing engineering and test practices, including relevant module-boundary and authorization checks.

Reuse existing mechanisms where they meet the requirements. Record material gaps discovered during exploration and distinguish genuine prerequisites from Exercise Library work and downstream fog. Raise choices that materially expand scope or contradict existing guidance.

Explicitly outside foundation scope: Exercise Library feature implementation and catalogue research/import, system catalogue administration screens, equipment management screens, downstream Training schemas and UI, Routines, Workout Logging, Plans, Plan Execution, Home/Overview/History features, cross-module Goals/check-in integration, localization implementation, tools infrastructure, agents, social sharing and wearable integrations.

## 3. Completion and handoff

The foundation is complete when:

1. Training's module ownership and integration follow existing application and engineering conventions, with any justified deviations documented.
2. Necessary module entry and infrastructure support the initial Exercise Library destination without exposing dead or placeholder capabilities. If functional navigation depends on Exercise Library delivery, enable it with that capability rather than creating an empty page.
3. Existing relevant checks pass; unknowns are not reported as verified behavior.
4. Requirements for as-of history, authorization and domain ownership are understood, and actual supporting mechanisms or gaps are recorded. Detailed verification using exercise records occurs during Exercise Library work, not through speculative downstream models.
5. The first Exercise Library work can proceed without requiring resolution of downstream fog.

Use the existing Exercise Library requirements for the next exploration. At completion of each subsequent capability, elaborate the next capability's detailed requirements with the user. Do not generate a comprehensive implementation backlog for the remaining Training module in advance.
