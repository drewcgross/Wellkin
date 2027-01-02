# Wellkin

Wellkin is an extensible personal wellness platform: a core framework to which wellness modules are added over time, designed so AI agents can later act as first-class participants.

## Language

Terms are grouped by the module that owns them, with core terms first. Each module names its own concepts with its own nouns rather than reusing another module's. Where two modules must share a word, each entry names its module after the headword, e.g. **Recording** (Biometrics), and an unqualified use means the meaning in the section it sits in. Plain verbs such as record are not terms: any module may use them.

An _Avoid_ list stops a word being used for the term it sits under, not everywhere. Another concept may use the word once its own entry here defines it. Template, log and entry (other than content entry) are reserved for modules such as Training and Nutrition: leave them unused until those modules define them.

### Core

**Wellness module**:
A self-contained wellness capability (e.g. the Biometrics module, the Training module) that plugs into the core framework.
_Avoid_: Domain, plugin, feature, pillar

**System module**:
A self-contained capability that is not about wellness, such as content management, and plugs into the core framework the same way a wellness module does.
_Avoid_: Admin module, core module, plugin

**Core framework**:
The module-agnostic foundation every wellness module and system module plugs into.
_Avoid_: Platform core, kernel, shell

**User**:
The person whose wellness data is being viewed and recorded.
_Avoid_: Account (for the person), profile, member

**Principal**:
Whoever is acting when something in Wellkin happens: the user, or later an agent or Wellkin itself. Every change is attributed to a principal.
_Avoid_: Actor, caller, requester

**Capability**:
A named action or question that a wellness module or the core framework offers, invoked by the application or an agent on behalf of a principal. It is the only way in to a user's data.
_Avoid_: Endpoint, API, service, tool

**Agent**:
An AI participant that acts within Wellkin through the same authorized capabilities available to the application.
_Avoid_: Bot, chatbot, assistant (as a generic term)

**Administrator**:
A user who may use Wellkin's administration tools, such as content management. Being an administrator never grants access to another user's wellness data.
_Avoid_: Admin role, superuser, staff, standard user (for everyone else, just "user")

**Module setting**:
A user's choice that only one module uses, owned by that module. It is never a preference.
_Avoid_: Preference (for a choice only one module uses), option

**Metric**:
One module's series of numbers that other modules, such as Goals, can find and read. Biometrics offers one metric for each measurement; another module might offer one for weekly workout distance. A metric is how a number is shared between modules, never what is tracked: in Biometrics, that is a measurement.
_Avoid_: Series, feed, measurement (when another module's numbers are meant)

**Retired**:
No longer offered for new use, while everything that already refers to it keeps its meaning. A retired definition can be restored. It is not deleted: deleting removes a record from view, whereas a retired record stays readable wherever it is referenced.
_Avoid_: Archived, inactive, disabled, deleted (for retired)

**Dashboard card**:
A summary a wellness module offers for the dashboard. A module may offer none, one, or several.
_Avoid_: Widget, tile, panel

### Account

**Account**:
How a user is known to Wellkin and, later, signs in: their username and email address. Each user has exactly one account.
_Avoid_: Login, identity, credentials

**Personal details**:
What a user chooses to tell Wellkin about themselves: first, last and preferred name, pronouns and date of birth. All are optional and never verified. Wellness data, such as height, stays in the wellness module that records it.
_Avoid_: Profile, demographics, identity

**Avatar**:
The image that represents a user in Wellkin: their initials, or a picture they upload.
_Avoid_: Profile picture, icon, photo

**Preferences**:
A user's choices for how all of Wellkin presents things to them: unit system, time zone, date format, time format and first day of week. Preferences never change what is recorded. A choice that only one module uses is a module setting, not a preference.
_Avoid_: Settings, user settings, options, configuration

**Unit system**:
A user's preference for how measurements are shown and entered: metric or imperial. It never changes what is recorded.
_Avoid_: Units setting, measurement system

### Biometrics

**Measurement**:
A kind of thing Wellkin can track for a user, such as weight, perceived energy, or discomfort in the left shoulder. Wellkin defines the standard measurements; a user can also create their own custom measurements, which belong only to them. A measurement is the kind, never one recorded value: that is a reading.
_Avoid_: Measure, metric (when the measurement itself is meant), biometric, stat, concept

**Measurement definition**:
How a measurement is assessed: its value type and what gives a value meaning, such as its unit or a scale's bounds. A measurement has one or more definitions over time; changing how it is assessed adds a new definition instead of changing the meaning of earlier readings.
_Avoid_: Version, methodology

**Derived measurement**:
A measurement Wellkin calculates from other measurements' readings, such as BMI. It has no readings of its own and cannot be entered.
_Avoid_: Calculated metric, computed field

**Reading**:
One recorded value of a measurement for a user, assessed under one of its measurement definitions. Every reading belongs to a recording.
_Avoid_: Entry, log, measurement, data point, observation

**Recording**:
One occasion on which a user records one or more readings together. It carries when they were collected and an optional note describing the circumstances.
_Avoid_: Session, entry, submission, collection event

**Correction**:
Changing a reading or recording that was recorded inaccurately. It is not a new reading; earlier versions are kept as history.
_Avoid_: Update, overwrite

**Group**:
A named set of measurements a user keeps, with an optional short description. Every group is either a check-in or a tracking group.
_Avoid_: Set, list, collection

**Check-in**:
A group of measurements a user records together, such as a daily check-in. Performing a check-in produces a recording. It never implies a schedule or an obligation.
_Avoid_: Routine, template, check-in group

**Tracking group**:
A group of measurements a user organizes for review and presentation. Independent of check-ins; membership implies nothing about collection.
_Avoid_: Collection, watchlist

### Goals

**Goal**:
An aim a user sets for something Wellkin tracks: a target value to reach, optionally by a deadline.
_Avoid_: Target, objective, plan (a plan is a separate concept; a goal can be to follow one)

### Training

**Exercise**:
A reusable definition of a movement, technique or physical activity, such as a push-up, a plank hold, a run or a game of tennis, with the performance fields that apply to it. Wellkin maintains system exercises; a user can create private exercises of their own. An exercise is never one occasion of doing it.
_Avoid_: Movement, activity type, workout (a workout is an occasion, not a definition)

**Alternate name**:
Another familiar name for an exercise, such as "press-up" for a push-up, used to find it. Never a different exercise.
_Avoid_: Alias, synonym, nickname

**Performance field**:
A kind of value that can be recorded when an exercise is performed, such as repetitions, load, assistance, hold, duration or distance. Wellkin defines them; each exercise names the ones that apply. Never a measurement, even when it shares a unit or a name with one.
_Avoid_: Recording characteristic, measurement, metric, measure

**Load**:
The resistance an exercise is performed against, as labelled on what provides it: a plate, dumbbell, weight stack or band. Never added to bodyweight, and never compared across exercises, since each exercise fixes what its load means.
_Avoid_: Weight, added load, resistance (alone)

**Assistance**:
Labelled help that makes an exercise easier, such as an assistance band or a counterweight machine; less assistance is harder. Never negative load.
_Avoid_: Negative weight, counterweight (alone)

**Hold**:
Time spent in one static position, such as a plank or a wall squat. Distinct from duration, which is time spent in continuous activity.
_Avoid_: Time under tension, isometric time

**Laterality**:
Whether an exercise works both sides together, one side at a time, or alternates between sides. It decides whether repetitions and holds count per side.
_Avoid_: Sidedness, unilateral flag

**Load basis**:
Whether an exercise's load counts each implement held, as with two dumbbells, or the total, as with a barbell or a single dumbbell. Fixed by the exercise, never chosen when recording. Only an exercise that records load has one.
_Avoid_: Per-hand weight, weight mode

**Activity category**:
The one broad kind of activity an exercise belongs to, such as strength, cardio, mobility, balance, sport or martial arts. Maintained by Wellkin.
_Avoid_: Type, modality, sport (a sport is one kind of category), category alone

**Exercise family**:
A named group of related exercise variations, such as push-ups. An exercise belongs to at most one. Membership never means the variations share muscles or equipment, or can replace each other. Maintained by Wellkin.
_Avoid_: Variation group, parent exercise, substitutes

**Muscle group**:
A common grouping of muscles, such as chest, forearms or hamstrings, that Wellkin can show on its anatomy illustration. An exercise names the groups it is intended to work, each as primary or secondary. Describes intended involvement, never measured activation.
_Avoid_: Muscle, body part, target, body region

**Equipment**:
A kind of thing an exercise needs, named by what it does rather than its make, such as a barbell, an elevated surface or a leg press machine. Maintained by Wellkin.
_Avoid_: Gear, apparatus, machine (one kind of equipment)

**Equipment requirement**:
What an exercise needs in order to be done: no equipment, not yet known, or a set of needs that must all be met, each by any one of its alternatives. A supported and an unsupported version of a movement are separate exercises, never one requirement with optional equipment.
_Avoid_: Prerequisites, kit list, optional equipment

**Available equipment**:
The equipment a user can use, whether they own it or have access to it elsewhere. Private to that user. Either not yet set up, explicitly none, or a list.
_Avoid_: Inventory, home gym, gear

**Reference image**:
An image attached to an exercise to show how it is done: by its owner on their own exercise, or by Wellkin on a system exercise. Seen only by those who can see the exercise.
_Avoid_: Media, attachment, photo

**Reference link**:
A web address an exercise points to for more information: one video on a site Wellkin allows. A link added before that was required may be another page of the site, such as a channel or playlist, and stays.
_Avoid_: Media, video (alone), URL, embed

**Favourite**:
An exercise or routine, system or their own, that a user marked to find again. Private to that user, and kept through the exercise's or routine's retirement. Never a recommendation or a rating.
_Avoid_: Bookmark, saved exercise, starred, like

**Personal tag**:
A label a user creates and attaches to exercises and routines, system or their own, to organize them for themselves. One set of labels serves both. Private to that user, and never a system classification.
_Avoid_: Tag alone, label, category

**Routine**:
A reusable prescription for one workout: an ordered sequence of steps. Never scheduled, and never a record of what was performed.
_Avoid_: Template, workout, session, program

**Group of routines**:
A named, ordered list of existing routines, such as a set of routines offered together. The interface calls it a "Routine group". It refers to its routines and never copies them; a routine can be in several groups. It can be retired and restored, never deleted. It holds no days or schedule, which belong to a plan.
_Avoid_: Program, collection, folder, plan (for a group of routines)

**Step**:
One item in a routine's ordered sequence: an exercise step, warm-up, cooldown, rest, instruction or series. Being a step never makes it an activity.
_Avoid_: Element, item, block, entry

**Exercise step**:
A step that prescribes an exercise as one or more sets. The same exercise may appear in several exercise steps with different prescriptions. An exercise used to warm up, cool down or recover actively is still just an exercise step.
_Avoid_: Exercise occurrence, routine exercise, exercise entry

**Set**:
One prescribed bout of an exercise step, either warm-up or working. Each set carries its own prescription.
_Avoid_: Bout, effort

**Drop set**:
A working set followed at once by one or more drops. It counts as one set.
_Avoid_: Strip set, descending set

**Drop**:
Extra work straight after a set, usually with less load. Never counted in the set's own repetitions.
_Avoid_: Back-off set, mini-set

**Rest-pause set**:
A working set whose repetitions are a total, reached in several parts with short pauses between. It counts as one set.
_Avoid_: Cluster, myo-reps

**Part**:
A drop, or one of the stretches of work that make up a rest-pause set. There is no recovery between parts.
_Avoid_: Mini-set, sub-set

**Warm-up** and **cooldown**:
A step for warming up or cooling down without naming each exercise performed. Never an exercise. A warm-up set is a set, not this step.
_Avoid_: Warm-up exercise, cooldown exercise

**Series**:
A step whose steps are performed in order for a number of rounds. Rounds repeat, but an exercise's targets may differ by round. Circuit, superset and interval describe a series; they are not kinds of it.
_Avoid_: Circuit, superset, interval block, group

**Clock format**:
A way of running a series against a clock instead of for fixed rounds alone: as many rounds as possible, every minute, or for time. The series then has a result of its own.
_Avoid_: Block, scoring, mode

**As many rounds as possible**:
A clock format that repeats the series until a set time is up. Never used for a set done to failure.
_Avoid_: AMRAP (except in a hint)

**Every minute**:
A clock format that starts new work at the start of each interval, whatever time the last one left over.
_Avoid_: EMOM (except in a hint)

**Interval**:
One slot of an every minute series, a minute long unless its author changes it. It holds the whole series or one of its steps. "Intervals" as the label of a run and walk series only describes it.
_Avoid_: Round (for an interval), slot

**For time**:
A clock format that asks for a fixed amount of work done as fast as possible.
_Avoid_: Race, time trial

**Time cap**:
The longest a for time series may take. Optional.
_Avoid_: Time limit, cutoff

**Continuous timing**:
A setting of a series with fixed rounds: steps with an exact time move on by themselves, and the others wait for the user.
_Avoid_: Autoplay, auto-advance

**Round**:
One pass through a series.
_Avoid_: Lap, cycle, set (for a round)

**Rest**:
A step for an intentional break, such as to hydrate or move between stations.
_Avoid_: Recovery (for a rest step), pause

**Recovery**:
The break between the sets of an exercise step or the rounds of a series, never after the last one. A series in a clock format has none. Walking between running intervals is an exercise step, not recovery.
_Avoid_: Rest (for recovery), rest period

**Prescription**:
What a routine asks for at one point: the targets and note of a set, step or recovery.
_Avoid_: Plan, programming

**Target**:
One prescribed value for a performance field, a duration or a pace, such as 8 to 12 repetitions or 5:30 to 6:00 per km. An absent target is unspecified, never zero.
_Avoid_: Goal, requirement, minimum

**To failure**:
A repetitions or hold target met by continuing until good form can't be kept, in place of a value or range. Chosen by the routine's author, never a default.
_Avoid_: AMRAP, max effort, until exhaustion

**Note**:
Guidance a routine's author adds to the routine, a step or a set. Never the exercise's own instructions on how to do it.
_Avoid_: Instruction (for guidance on a routine, step or set), cue, comment

**Instruction**:
A step that gives guidance on its own at a point in the sequence, such as "repeat last week if your shoulder is sore". It records nothing.
_Avoid_: Note step, note (for this step)

**Workout**:
One occasion of physical activity, under way or finished, with or without a routine. Never reusable: a routine is the reusable prescription.
_Avoid_: Session, log, occurrence

**Live workout**:
A workout recorded as it happens, either running or paused. A workout entered after the fact is never one.
_Avoid_: Active session, tracking, in-progress workout

**Last time**:
What was recorded the last time the same routine was done. Never used for the same exercise done in another routine.
_Avoid_: Previous, last session

**Past performance**:
What was recorded for an exercise in any earlier workout. A reference for what the user could do, never a target.
_Avoid_: History (for one exercise's values), personal best, historical default

### Content

**Content owner**:
The core framework, a wellness module or a system module, as the owner of the application text it shows. Identical wording under two owners is two separate content entries.
_Avoid_: Module (when core is meant), namespace

**Content entry**:
One piece of application-authored text, such as a heading, button label, notification or screen-reader text, identified by a stable key and belonging to one content owner. Wellkin supplies its default wording; an administrator may customize it. Never user-authored text or domain knowledge.
_Avoid_: Key (the identifier, not the entry), string, message, copy

**Domain knowledge**:
Text that describes the world Wellkin knows about, such as an exercise, muscle group or equipment name, rather than how to use Wellkin. It stays true however the application is presented. Owned by its module, never a content entry.
_Avoid_: Content, copy, catalogue text

**Content version**:
A numbered set of customizations to one content owner's content entries. Entries it does not customize use their default wording. A version is a draft until published; once published it never changes. Each owner has exactly one live version at a time, and any earlier published version can be made live again.
_Avoid_: Working version, release, revision, snapshot
