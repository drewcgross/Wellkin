import { VocabularyTab } from "./vocabulary-tab.tsx";

// One route component per Training catalogue tab, so each tab is its own lazy route.

export const EquipmentTab = () => <VocabularyTab vocabulary="equipment" />;
export const ActivityCategoriesTab = () => <VocabularyTab vocabulary="activityCategory" />;
export const FamiliesTab = () => <VocabularyTab vocabulary="family" />;
export { BuiltInTab } from "./built-in-tab.tsx";
