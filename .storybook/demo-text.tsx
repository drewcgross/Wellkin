// Stand-in module copy for stories of core primitives, which core's own catalogue cannot supply
// (a weight label, a delete prompt, a success toast). Wrap a story in `withDemoText` and build descriptors with
// `demo(...)`, as a module does with its own catalogue.
import type { Decorator } from "@storybook/react-vite";
import { type DescriptorOf, coreCatalogue, createTextRenderer } from "@wellkin/core";
import { TextProvider } from "@wellkin/core/web";

const demoCatalogue = {
  "demo.weight": "Weight",
  "demo.weightHint": "Your weight this morning.",
  "demo.weightRange": "Enter a weight between {min} and {max}.",
  "demo.deleteReading.title": "Delete this reading?",
  "demo.deleteReading.body": "The reading from {day} is removed for good. This can't be undone.",
  "demo.deleteReading.confirm": "Delete reading",
  "demo.readingSaved": "Reading saved",
  "demo.readingActions": "Actions for {value}",
  "demo.correct": "Correct",
  "demo.remove": "Remove",
  "demo.contentStudio": "Content Studio",
  "demo.editThisPage": "Edit this page",
  "demo.personalDetails": "Personal details",
  "demo.tabs": "Sleep",
  "demo.tabs.overview": "Overview",
  "demo.tabs.nights": "Nights",
  "demo.tabs.napsAndDreams": "Naps & dreams",
  "demo.tabs.bedtimes": "Bedtimes and wake-up times",
  "demo.settings.name": "Your name",
  "demo.settings.firstName": "First name",
  "demo.settings.lastName": "Last name",
  "demo.settings.bedtime": "Bedtime",
  "demo.settings.bedtimeHint": "When you usually go to sleep.",
  "demo.settings.routine": "Your routine",
  "demo.settings.firstDay": "First day of week",
  "demo.newNight": "New night",
  "demo.newNightIntro": "Note how a night went.",
  "demo.saveNight": "Save night",
  "demo.nights.backToList": "All nights",
  "demo.nights.recent": "Recent nights",
  "demo.breadcrumb": "Breadcrumb",
  "demo.nights.list": "Nights you recorded",
  "demo.nights.night": "Night",
  "demo.nights.note": "Note",
  "demo.nights.quality": "Quality",
  "demo.nights.actions": "Actions for {night}",
  "demo.nights.rename": "Rename",
  "demo.nights.find": "Find a night",
  "demo.nights.count": "{count, plural, one {# night} other {# nights}}",
  "demo.nights.noMatch": "No nights match your search and filters.",
  "demo.nights.anyQuality": "Any quality",
  "demo.notes.title": "Night notes",
  "demo.notes.close": "Close night notes",
  "demo.tags.remove": "Remove {name} from your tags",
  "demo.tags.add": "Add a tag",
  "demo.steps.removed": "{name} removed",
  "demo.steps.moved": "{name} moved into #1 - Superset. Its 2 warm-up sets were removed.",
  "demo.sets.load": "Load",
  "demo.sets.reps": "Reps",
  "demo.sets.enterLoad": "Enter the load, or remove this set.",
  "demo.step.instruction": "Instruction",
  "demo.step.writeInstruction": "Write the instruction, or remove this step.",
  "demo.time.warmUp": "Warm-up",
  "demo.time.hold": "Hold",
  "demo.time.recovery": "Recovery between rounds",
  "demo.time.lessRecovery": "15 seconds less recovery",
  "demo.time.moreRecovery": "15 seconds more recovery",
  "demo.time.pace": "Pace",
} as const;

/** Checks a demo descriptor's key and values against the demo catalogue. */
export const demo = (descriptor: DescriptorOf<typeof demoCatalogue>) => descriptor;

const render = createTextRenderer({ bundled: { ...coreCatalogue, ...demoCatalogue } });

export const withDemoText: Decorator = (Story) => (
  <TextProvider render={render}>
    <Story />
  </TextProvider>
);
