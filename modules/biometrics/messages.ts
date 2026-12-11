// Public entrypoint (@wellkin/biometrics/messages): the module's UI text, shared by its server
// and web manifests. English is the source of truth and, through `as const`, the key type.
export const biometricsMessages = {
  "modules.biometrics.name": "Biometrics",
  "modules.biometrics.measures": "Measures",
  "modules.biometrics.measure.weight": "Weight",
  "modules.biometrics.measure.body-fat": "Body fat",
  "modules.biometrics.measure.waist": "Waist",
} as const;

export type BiometricsMessages = typeof biometricsMessages;
