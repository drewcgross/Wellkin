# Wellkin — Exercise Library requirements

Status: Initial detailed requirements for the first Training capability. Parent: [Training module requirements](TRAINING_REQUIREMENTS.md).

## Objective

Provide a searchable, extensible and reliable exercise knowledge layer that supports diverse physical activities and can be used by Routines, Workout Logging and future authorized agents. Establish useful user experiences before implementing downstream scheduling or coaching.

These requirements define observable capabilities and constraints, not a prescribed schema, component hierarchy or API design. Follow the existing Wellkin engineering, composition, behavior and copy guides.

## EL-1. Exercise definitions

The system supports both system-maintained exercises and private user-defined exercises. Users can view system definitions but cannot alter them. A user can create an independent private exercise from scratch or from a copy of an available exercise; subsequent changes to either definition do not silently change the other.

An exercise can represent a discrete movement, technique or broader physical activity, including running, walking, hiking, swimming, cycling or sport. Interval prescriptions are represented in routines, rather than requiring a separate exercise for every interval pattern.

The definition supports:

| Information | Purpose |
|---|---|
| Name | Identifies the exercise. |
| Alternate names | Recognize and search for familiar terminology. |
| Description and instructions | Describe the activity and how to perform it, where appropriate. |
| Activity categories | Group by activity, such as strength, calisthenics or endurance. |
| Exercise family | Discover related variations, such as push-ups. |
| Equipment requirements | Identify functional equipment needs. |
| Primary and secondary muscle groups | Describe intended involvement where meaningful. |
| Movement characteristics | Distinguish relevant characteristics such as bilateral, unilateral or alternating movement. |
| Recording characteristics | Identify supported recordable quantities and observations. |
| Reference media | Private images and external reference links. |
| Ownership and lifecycle | Distinguish system or personal definitions and their availability. |

Require a meaningful name. Other fields should be collected as useful and necessary for the activity; avoid requiring muscle groups, equipment or detailed instructions for every activity. A private definition can be enriched later. The system must allow removal/retirement of private definitions from active selection without invalidating existing references or historical records.

Exercise identity reflects meaningful movement or equipment differences. A change in the amount of resistance using the same movement/equipment does not by itself require a new exercise. Assisted machine pull-ups may be distinct from unassisted or weighted pull-ups; exercise families group related movements without declaring equivalent effects.

## EL-2. Classification and discovery

- Provide a browsable library of accessible system and personal exercises, with individual detail views.
- Search by exercise name and alternate names. Offer useful filtering by activity category, family, muscle group, equipment and personal/custom status as appropriate.
- Categories, exercise families, muscle groups, equipment and recording-field meanings use system-maintained classifications; do not conflate these concepts into an undifferentiated tag list.
- Users may assign optional personal tags for their own organization.
- Users may mark and unmark accessible exercises as favourites. Make favourites readily discoverable for future routine construction and recording.
- From exercise detail, users can discover accessible related variations through their shared exercise family, including their own custom variations.
- Each variation retains independent descriptions, equipment, recording characteristics and muscle involvement. Do not imply that related variations are interchangeable or suitable substitutes for every user.
- Retired exercises are not offered for new use by default, but historical references remain understandable.

Exercise discovery should use the established List and detail composition pattern where appropriate. Design responsive list/detail and filtering behavior for desktop and narrow screens without introducing a competing module navigation pattern. Use existing empty and recoverable error patterns.

## EL-3. Equipment requirements and availability

Maintain a system equipment catalogue and associate relevant equipment requirements with exercise definitions.

- Use functional equipment categories. For example, a step-up can require an elevated surface without distinguishing a stair from a suitable platform. Where equipment materially changes the movement, a separate exercise variation may be appropriate.
- Support simple equipment alternatives when they do not materially change the exercise. Requirements should accurately distinguish alternatives from equipment needed together.
- Represent activities that need no equipment; do not assume equipment is unnecessary just because requirements are unknown or unspecified.
- Allow users to maintain an inventory of equipment types available to them, including access to equipment they do not own.
- Distinguish a not-yet-established inventory from an explicit selection of no available equipment.
- Permit filtering the library by the user's available equipment. Consider known requirements and alternatives; do not claim compatibility when the information is insufficient. The filter is a discovery aid, not a safety or suitability assessment.
- Keep personal availability private and separate from exercise definitions. Make it accessible for authorized future routine/plan generation.

v1.0 does not need equipment quantities, available weight increments, specific models, multiple location-specific inventories, band calibration or automated substitutions.

## EL-4. Recording characteristics

Users defining custom exercises can select applicable fields from a controlled system-maintained catalogue. System exercise maintainers use the same vocabulary. An exercise can support multiple applicable fields; the exercise model must not assume weight and repetitions are universal.

The following illustrates the initial catalogue to validate during implementation; exact field definitions, units and minimum seed coverage should be established with representative activities rather than adding unused measures indiscriminately.

| Field area | Representative characteristics |
|---|---|
| Repetition | Reps, per-side or alternating repetitions as applicable. |
| Resistance | Added load, assistance, band or equipment-specific resistance. |
| Time | Activity duration, hold duration, recovery duration where applicable. |
| Distance | Distance, elevation gain. |
| Intensity | Reps in reserve, perceived exertion, heart rate where available. |
| Speed/output | Pace, speed, cadence, power, where meaningful. |
| Observations | Notes and symptoms are universally available in recording contexts. |

Resistance and assistance have distinct meanings. Added resistance, bodyweight, assisted movement and equipment resistance must not be treated as interchangeable quantities. Allow resistance information that does not require inventing an equivalent mass for a band or machine setting.

A controlled field may have units, value semantics and appropriate validation. Respect Wellkin's unit preferences without changing the meaning of historical values. Do not require users to record redundant derived values when reliable derivation is possible from recorded inputs; retain unknown values as unknown.

The boundary between definition, prescription and record is important:

- The exercise definition identifies applicable characteristics.
- A routine can prescribe targets or identify expected values for a particular occurrence.
- A recorded session contains the actual values supplied or confirmed by the user.

Detailed target selection, set/interval entry, timer behavior, historical comparison and offline saving belong to Routines and Workout Logging, not an Exercise Library implementation. Do not build a custom-field designer or a speculative general-purpose analytics engine.

## EL-5. Muscle visualization

- Create an original Wellkin front-and-back anatomical illustration with identifiable muscle regions.
- Use a shared system vocabulary at the level of common muscle groups as the default. Include more detail only when useful and supported by the content.
- On exercise detail, distinguish intended primary and secondary muscle groups with a clear legend and accessible text equivalent; do not rely solely on color.
- Render a neutral state or omit the visualization when muscle classification is not meaningful or available. Do not infer a target muscle solely from exercise-family membership.
- The visual describes intended muscle involvement, not measured activation, fatigue or clinical findings.
- Design the asset to permit reuse in future routine and session summaries, but do not implement those summaries here.
- No exercise animations are planned. Do not reuse Garmin/OpenGym diagrams, animation assets or visual identity.

## EL-6. Reference images and links

- Users can attach images to private exercises, view them and remove them.
- Bound image count and per-file size, validate supported image types, resize appropriately and remove unnecessary metadata. Enforce limits consistently at the appropriate trust boundaries; communicate them before upload.
- Initial proposed limits for validation are up to five images per exercise and 10 MB per uploaded source image. These are provisional, not user-confirmed limits; report the final proposed limits and rationale rather than assuming they are immutable.
- Support external references, including video links. Video file upload, hosting and animation production are out of scope.
- YouTube embedding may be evaluated as an optional convenience; links must remain useful without an embed. Do not load an external player until requested by the user, and do not embed arbitrary untrusted HTML.
- Uploaded media inherits exercise privacy and authorization. Copying an accessible exercise may retain permitted references, but must not bypass ownership or third-party rights.

## EL-7. Administration and lifecycle

Authorized administrators can create, edit and retire system exercise records through administration, separate from Content Studio (these are knowledge records, not application wording).

System classifications, equipment and recording characteristics should be maintained consistently by authorized maintainers; their management experience should meet demonstrated maintenance needs without inventing a generic configuration platform.

Changes to definitions must preserve existing adopted prescriptions and historical record meaning. Retirement prevents new selection by default without breaking existing routines or recorded history. Use established Wellkin authorization and lifecycle practices; leave the concrete versioning or snapshot approach to design. Do not expose private exercise content to unauthorized users or publish it as system data.

## EL-8. Baseline catalogue research and import

Deliver a separate research and initial import story, not a requirement to build a large catalogue before the library can be validated.

1. Research mature tools, credible exercise references and real user workflows, including gaps and edge cases. Use OpenGym's source repository as a domain reference, not an implementation template.
2. Establish consistent classification, naming and recording characteristics across activity examples.
3. Curate an initial catalogue containing representative strength, bodyweight, assistance, isometric and timed activities, running/walking, cycling, mobility, swimming, martial arts and recreational activities.
4. Record source and provenance for imported or researched content; verify licensing before using any third-party expression, data, code or artwork. No OpenGym animations or anatomical assets.
5. Review content for accuracy, meaningful classifications, duplicates and unsupported claims. A user-defined exercise is not implicitly validated by Wellkin.
6. Prepare an initial import with validation and predictable re-runs that do not duplicate entries or silently alter user content. Keep the import distinct from personal exercise creation.

Measure success by meaningful coverage and data quality, not an arbitrary number of exercises. Maintainability matters more than seed volume.

Research references (not content reuse approvals):
- OpenGym repository and third-party notices: https://github.com/DuarteSantos8/openGym and https://github.com/DuarteSantos8/openGym/blob/main/NOTICE.md
- OpenGym feature documentation: https://opengym.ch/docs
- Hevy logger: https://www.hevyapp.com/use-cases/workout-logger/
- TrainingPeaks structured workout builder: https://help.trainingpeaks.com/hc/en-us/articles/235164967-Structured-Workout-Builder

OpenGym's AGPL project license is not blanket permission for its third-party assets. Its catalogue contains content with differing provenance. Verify any contemplated reuse separately against the intended Wellkin license; independently implement behavior and illustrations.

## Acceptance scenarios

- A user can find and view a system exercise, favourite it, discover variations and create an independent private copy without changing the original.
- A user can define a custom exercise selecting relevant classifications, equipment and recording fields without being forced to fill unrelated fields, and later edit or retire it.
- A user with a known equipment inventory can discover exercises matching it, including equipment-free activities, and distinguish this from an unknown inventory. Alternatives and combined requirements are interpreted correctly.
- Two related exercise variations can legitimately have different muscle involvement, equipment or recording characteristics.
- Examples include a loaded strength movement, band-assisted exercise, timed hold, distance-based activity and a recreational activity. All can be defined without shoehorning them into sets/reps.
- Muscle information is understandable without color or an available diagram. A missing muscle classification is not represented as measured inactivity.
- User reference images respect limits and access controls; video links remain usable without third-party embeds.
- An administrator can maintain a system exercise without changing a user's private copy or invalidating historical meaning. A non-administrator cannot make system changes or access another user's private definitions or media.
- Loading, error, empty search, no matching equipment results and narrow-screen states follow existing behavior and composition patterns.
- Initial catalogue import has representative coverage, documented provenance and repeatable validation.

## Implementation slicing and deferred decisions

Suggested workstreams: domain/module foundation; exercise catalogue and discovery; private exercise management; administration; anatomy illustration; equipment availability; seed research and import. Work may be split further based on dependencies. Keep tickets scoped to relevant requirements; do not require every agent to load the full downstream domain.

Not included: exercise sharing, public user content, exercise animations, uploaded video hosting, arbitrary recording fields, detailed equipment inventories, automatic recommendations, workout execution, routine/plan scheduling or advanced performance analytics.

Open implementation decisions include precise recording field seed scope, taxonomy granularity and values, final media limits, exact mobile composition, and storage/versioning approach. Raise material product tradeoffs; otherwise implement against existing guidance without expanding it speculatively.
