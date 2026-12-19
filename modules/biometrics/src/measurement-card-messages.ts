// Overview's measurement cards' UI text, part of the module's catalogue (`messages.ts`).
export const measurementCardMessages = {
  "modules.biometrics.overview.measurementsTitle": "Your measurements",
  "modules.biometrics.overview.viewAllMeasurements": "View all measurements",
  // Labels the picker beside the heading: Recently recorded, or one of the user's tracking groups.
  "modules.biometrics.overview.show": "Show",
  "modules.biometrics.overview.recentlyRecorded": "Recently recorded",
  // In place of the cards when the chosen tracking group holds none of the user's measurements.
  "modules.biometrics.overview.groupEmpty": "This group has no measurements yet.",
  // Above the cards when the chosen tracking group holds more than fit.
  "modules.biometrics.overview.groupFirstFew":
    "Showing the first {shown, plural, other {#}} of {total, plural, other {# measurements}} in this group.",
  // A card's bare chevron, to a screen reader: the card's visible text leaves its target unsaid.
  "modules.biometrics.overview.viewMeasurementHistory": "View {measurement} history",
} as const;
