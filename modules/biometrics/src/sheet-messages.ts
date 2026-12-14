// The recording sheet's copy, part of the module's catalogue (`messages.ts`).
export const sheetMessages = {
  "modules.biometrics.sheet.recordMeasure": "Record {measure}",
  "modules.biometrics.sheet.latest": "Latest: {value} · {date}",
  "modules.biometrics.sheet.collected": "Collected",
  "modules.biometrics.sheet.now": "Now",
  "modules.biometrics.sheet.change": "Change",
  "modules.biometrics.sheet.useNow": "Use now",
  "modules.biometrics.sheet.clear": "Clear",
  "modules.biometrics.sheet.clearNamed": "Clear {measure}",
  "modules.biometrics.sheet.addNote": "Add a note",
  "modules.biometrics.sheet.save":
    "{count, plural, =0 {Save readings} one {Save # reading} other {Save # readings}}",
  "modules.biometrics.sheet.entered":
    "{count, plural, =0 {No readings entered} one {# reading entered} other {# readings entered}}",
  "modules.biometrics.sheet.blankSkipped": "Measures left blank won't be recorded.",
  "modules.biometrics.sheet.saved":
    "{count, plural, one {# reading saved} other {# readings saved}}",
} as const;
