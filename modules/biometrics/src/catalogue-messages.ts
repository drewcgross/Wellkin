// The Measurements catalogue's controls and the list-then-detail layout, part of the module's
// catalogue (`messages.ts`).
export const catalogueMessages = {
  "modules.biometrics.catalogue.show": "Show",
  "modules.biometrics.catalogue.recorded": "Recorded",
  "modules.biometrics.catalogue.all": "All",
  "modules.biometrics.catalogue.filters": "Filters",
  // Beside Filters, while any are on: the list may be narrowed by filters out of sight.
  "modules.biometrics.catalogue.filtersOn":
    "{count, plural, one {# filter on} other {# filters on}}",
  "modules.biometrics.catalogue.noRecordedMatch": "None of your recorded measurements match.",
  "modules.biometrics.catalogue.searchAll": "Search all measurements",
  "modules.biometrics.measurements.backToList": "All measurements",
  "modules.biometrics.measurements.choose": "Choose a measurement to see its readings.",
} as const;
