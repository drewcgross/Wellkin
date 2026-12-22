// Training's text for available equipment: the Your equipment tab and Fits my equipment. Spread
// into `trainingMessages`. Copy frames the list as a way to find exercises, never as a judgement
// of whether one suits the user.
export const equipmentMessages = {
  "modules.training.tabs.equipment": "Your equipment",
  "modules.training.equipment.title": "Your equipment",
  "modules.training.equipment.section": "Equipment you can use",
  "modules.training.equipment.notSetUp":
    "List the equipment you can use, at home or elsewhere, to find exercises that fit it.",
  "modules.training.equipment.clearing":
    "Saving clears your equipment preferences. Fits my equipment is hidden until you list equipment again.",
  "modules.training.equipment.choose": "Choose equipment",
  "modules.training.equipment.haveNone": "I have no equipment",
  "modules.training.equipment.haveNoneSaved":
    "You have no equipment. Fits my equipment shows exercises that need none.",
  "modules.training.equipment.add": "Add equipment",
  "modules.training.equipment.elsewhere": "Include what you can use elsewhere, such as at a gym.",
  "modules.training.equipment.nothingTicked":
    "Nothing ticked: saving records that you have no equipment. To stop finding exercises by equipment, clear your equipment preferences instead.",
  "modules.training.equipment.noChoices": "No equipment to choose from yet.",
  "modules.training.equipment.retired": "Retired",
  "modules.training.equipment.clear": "Clear equipment preferences",
  "modules.training.equipment.saved": "Equipment saved",
  "modules.training.equipment.private":
    "Only you see this. It helps you find exercises; it doesn't say whether one suits you.",
  "modules.training.catalogue.fits": "Fits my equipment",
  "modules.training.catalogue.listEquipment": "List your equipment",
  "modules.training.catalogue.yourEquipment": "Your equipment",
  "modules.training.catalogue.countFitting":
    "{count, plural, one {# exercise} other {# exercises}} · {hidden, plural, one {# hidden because its equipment isn't specified} other {# hidden because their equipment isn't specified}}",
  "modules.training.fit.compatible": "Fits your equipment",
  "modules.training.fit.incompatible": "Needs equipment you haven't listed",
} as const;
