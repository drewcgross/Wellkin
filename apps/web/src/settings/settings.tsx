import { useText } from "@wellkin/core/web";

// Placeholder until the settings form lands (spec #21 "Settings"); the gear needs a destination.
export function Settings() {
  const text = useText();
  return (
    <div className="max-w-3xl">
      <h1 className="text-3xl">{text({ key: "core.settings.title" })}</h1>
    </div>
  );
}
