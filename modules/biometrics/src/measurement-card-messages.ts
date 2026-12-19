// Overview's measurement cards' UI text, part of the module's catalogue (`messages.ts`).
export const measurementCardMessages = {
  "modules.biometrics.overview.measurementsTitle": "Your measurements",
  "modules.biometrics.overview.viewAllMeasurements": "View all measurements",
  // Labels the picker beside the heading: Recently recorded, or one of the user's tracking groups.
  "modules.biometrics.overview.show": "Show",
  "modules.biometrics.overview.recentlyRecorded": "Recently recorded",
  // Above the cards when the chosen tracking group holds more than fit.
  "modules.biometrics.overview.groupFirstFew":
    "{shown, plural, other {The first #}} of its {total, plural, other {# measurements}}, in the group's order",
  // A card's bare chevron, to a screen reader: the card's visible text leaves its target unsaid.
  "modules.biometrics.overview.viewMeasurementHistory": "View {measurement} history",
} as const;
