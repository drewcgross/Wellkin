# Wellkin

Wellkin is an extensible personal wellness platform: a core framework to which wellness modules are added over time, designed so AI agents can later act as first-class participants.

## Language

An _Avoid_ list stops a word being used for the term it sits under, not everywhere. Another concept may use the word once its own entry here defines it. Session, routine, template, log and entry (other than content entry) are reserved for modules such as Workouts and Nutrition: leave them unused until those modules define them.

**Wellness module**:
A self-contained wellness capability (e.g. the Biometrics module, the Workouts module) that plugs into the core framework.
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

**Module setting**:
A user's choice that only one module uses, owned by that module. It is never a preference.
_Avoid_: Preference (for a choice only one module uses), option

**Measurement**:
A kind of thing Wellkin can track for a user, such as weight, perceived energy, or discomfort in the left shoulder. Wellkin defines the standard measurements; a user can also create their own custom measurements, which belong only to them. A measurement is the kind, never one recorded value: that is a reading.
_Avoid_: Measure, metric (when the measurement itself is meant), biometric, stat, concept

**Measurement definition**:
How a measurement is assessed: its value type and what gives a value meaning, such as its unit or a scale's bounds. A measurement has one or more definitions over time; changing how it is assessed adds a new definition instead of changing the meaning of earlier readings.
_Avoid_: Version, methodology

**Derived measurement**:
A measurement Wellkin calculates from other measurements' readings, such as BMI. It has no readings of its own and cannot be entered.
_Avoid_: Calculated metric, computed field

**Metric**:
One module's series of numbers that other modules, such as Goals, can find and read. Biometrics offers one metric for each measurement; another module might offer one for weekly workout distance. A metric is how a number is shared between modules, never what is tracked: in Biometrics, that is a measurement.
_Avoid_: Series, feed, measurement (when another module's numbers are meant)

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

**Goal**:
An aim a user sets for something Wellkin tracks: a target value to reach, optionally by a deadline.
_Avoid_: Target, objective, plan (a plan is a separate concept; a goal can be to follow one)

**Unit system**:
A user's preference for how measurements are shown and entered: metric or imperial. It never changes what is recorded.
_Avoid_: Units setting, measurement system

**Principal**:
Whoever is acting when something in Wellkin happens: the user, or later an agent or Wellkin itself. Every change is attributed to a principal.
_Avoid_: Actor, caller, requester

**Capability**:
A named action or question that a wellness module or the core framework offers, invoked by the application or an agent on behalf of a principal. It is the only way in to a user's data.
_Avoid_: Endpoint, API, service, tool

**Dashboard card**:
A summary a wellness module offers for the dashboard. A module may offer none, one, or several.
_Avoid_: Widget, tile, panel

**Agent**:
An AI participant that acts within Wellkin through the same authorized capabilities available to the application.
_Avoid_: Bot, chatbot, assistant (as a generic term)

**Administrator**:
A user who may use Wellkin's administration tools, such as content management. Being an administrator never grants access to another user's wellness data.
_Avoid_: Admin role, superuser, staff, standard user (for everyone else, just "user")

**Content owner**:
The core framework, a wellness module or a system module, as the owner of the application text it shows. Identical wording under two owners is two separate content entries.
_Avoid_: Module (when core is meant), namespace

**Content entry**:
One piece of application-authored text, such as a heading, button label, notification or screen-reader text, identified by a stable key and belonging to one content owner. Wellkin supplies its default wording; an administrator may customize it. Never user-authored text.
_Avoid_: Key (the identifier, not the entry), string, message, copy

**Content version**:
A numbered set of customizations to one content owner's content entries. Entries it does not customize use their default wording. A version is a draft until published; once published it never changes. Each owner has exactly one live version at a time, and any earlier published version can be made live again.
_Avoid_: Working version, release, revision, snapshot
