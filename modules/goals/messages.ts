// Public entrypoint (@wellkin/goals/messages): the module's UI text, shared by its server and web
// manifests. English is the source of truth and, through `as const`, the key type.
export const goalsMessages = {
  "modules.goals.name": "Goals",
  "modules.goals.newGoal": "New goal",
  "modules.goals.lists": "Goal lists",
  "modules.goals.tab.active": "Active ({count})",
  "modules.goals.tab.past": "Past ({count})",
  "modules.goals.active.empty": "No active goals. Set one on any measure to follow it here.",
  "modules.goals.past.empty": "Goals you close appear here.",
  "modules.goals.past.closed": "Closed {date}",
  "modules.goals.target.at_most": "At or below {value}",
  "modules.goals.target.at_least": "At or above {value}",
  "modules.goals.deadline.none": "No deadline",
  "modules.goals.deadline.by": "By {date}",
  "modules.goals.deadline.passed": "Deadline passed, {date}",
  "modules.goals.current": "Current {value}, {date}",
  "modules.goals.current.none": "No readings yet",
  "modules.goals.remaining": "{value} to go",
  "modules.goals.met": "Target met",
  "modules.goals.metOn": "Target met, first on {date}",
  "modules.goals.unavailable": "Unavailable. This goal is kept read-only.",
  "modules.goals.new.title": "New goal",
  "modules.goals.new.measure": "Measure",
  "modules.goals.new.latest": "Latest {value}, {date}",
  "modules.goals.new.noReadings": "No readings yet",
  "modules.goals.new.alreadyActive": "Already has an active goal",
  "modules.goals.new.target": "Target",
  "modules.goals.new.direction": "Direction",
  "modules.goals.new.atMost": "At or below the target",
  "modules.goals.new.atLeast": "At or above the target",
  "modules.goals.new.directionInferred.at_most":
    "Your latest is {latest}, so this goal is to get to or below the target. Change it if that's wrong.",
  "modules.goals.new.directionInferred.at_least":
    "Your latest is {latest}, so this goal is to get to or above the target. Change it if that's wrong.",
  "modules.goals.new.directionManual":
    "Choose whether to stay at or below, or at or above, the target.",
  "modules.goals.new.deadline": "Deadline (optional)",
  "modules.goals.new.submit": "Set goal",
  "modules.goals.new.saved": "Goal set",
  "modules.goals.new.chooseMeasure": "Choose a measure.",
  "modules.goals.new.chooseDirection": "Choose a direction.",
  "modules.goals.new.enterNumber": "Enter a number.",
  "modules.goals.new.outsideLimits": "Enter a target from {min} to {max}.",
  "modules.goals.new.inPast": "Choose today or a later date.",
  "modules.goals.new.noMeasures": "No measures can take a goal right now.",
} as const;

export type GoalsMessages = typeof goalsMessages;
