# Wellkin

Wellkin is an extensible personal wellness platform: a core framework to which wellness modules are added over time, designed so AI agents can later act as first-class participants.

## Language

**Wellness module**:
A self-contained wellness capability (e.g. the Biometrics module, the Workouts module) that plugs into the core framework.
_Avoid_: Domain, plugin, feature, pillar

**Core framework**:
The module-agnostic foundation every wellness module plugs into.
_Avoid_: Platform core, kernel, shell

**User**:
The person whose wellness data is being viewed and recorded.
_Avoid_: Account, profile, member

**Measurement**:
A kind of thing Wellkin can track for a user, such as weight, perceived energy, or discomfort in the left shoulder. Wellkin defines the standard measurements; a user can also create their own custom measurements, which belong only to them. A measurement is the kind, never one recorded value: that is a reading.
_Avoid_: Measure, metric, biometric, stat, concept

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

**Goal**:
An aim a user sets for something Wellkin tracks: a target value to reach, optionally by a deadline.
_Avoid_: Target, objective, plan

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
