// Public entrypoint (@wellkin/account/messages): the module's UI text, shared by its server and
// web manifests. English is the source of truth and, through `as const`, the key type.
export const accountMessages = {
  "system.account.name": "Account",
  "system.account.personalDetails.title": "Personal details",
  "system.account.personalDetails.saved": "Personal details saved",
  "system.account.account.title": "Account details",
  "system.account.account.note": "How Wellkin knows you. These can't be changed here.",
  "system.account.account.username": "Username",
  "system.account.account.email": "Email address",
  "system.account.name.title": "Your name",
  "system.account.name.first": "First name",
  "system.account.name.last": "Last name",
  "system.account.name.preferred": "Preferred name",
  "system.account.name.preferredHint":
    "What Wellkin greets you by. Leave it empty to use your first name.",
  "system.account.pronouns": "Pronouns (optional)",
  "system.account.age.title": "Your age",
  "system.account.dateOfBirth": "Date of birth (optional)",
  "system.account.age": "Age",
  "system.account.age.none": "Add a date of birth to see it",
  "system.account.error.nameTooLong": "Use 100 characters or fewer.",
  "system.account.error.pronounsTooLong": "Use 40 characters or fewer.",
  "system.account.error.hiddenCharacters":
    "Remove line breaks, tabs and hidden formatting characters.",
  "system.account.error.inFuture": "Enter a date that isn't in the future.",
  "system.account.error.tooLongAgo": "Enter a date in the last 130 years.",
} as const;

export type AccountMessages = typeof accountMessages;
