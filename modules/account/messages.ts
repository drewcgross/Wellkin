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
  "system.account.avatar.title": "Your avatar",
  "system.account.avatar.note": "Choose how you appear in Wellkin.",
  "system.account.avatar.initials": "Use my initials",
  "system.account.avatar.initialsHint": "Made from your first and last name.",
  "system.account.avatar.picture": "Use a picture",
  "system.account.avatar.pictureHint": "A picture you upload. It stays within Wellkin.",
  "system.account.avatar.upload": "Upload a picture",
  "system.account.avatar.replace": "Replace picture",
  "system.account.avatar.remove": "Remove picture",
  "system.account.avatar.saved": "Avatar saved",
  "system.account.avatar.error.unreadable": "Choose an image file, such as a photo.",
  "system.account.avatar.error.noWebp": "This browser can't prepare pictures. Try another browser.",
  "system.account.avatar.error.notWebp": "Wellkin couldn't use that picture. Try another one.",
  "system.account.avatar.error.tooLarge": "That picture is too large. Try another one.",
} as const;

export type AccountMessages = typeof accountMessages;
