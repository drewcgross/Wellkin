import { Button, useText } from "@wellkin/core/web";
import { CircleAlert } from "lucide-react";
import { type BiometricsText, useBiometricsText } from "./biometrics-text.ts";

interface LoadFailedProps {
  /** What couldn't be loaded, and that the user's data is safe. */
  message: BiometricsText;
  onTryAgain: () => void;
}

/**
 * In the place of a part of a page that couldn't load: says so, with Try again. While it tries
 * again the part shows its loading spinner instead, so a failure never reads as empty.
 */
export function LoadFailed({ message, onTryAgain }: LoadFailedProps) {
  const text = useText();
  const say = useBiometricsText();
  return (
    <div role="alert" className="flex flex-wrap items-center gap-3">
      <CircleAlert aria-hidden className="text-error size-5" />
      <span>{say(message)}</span>
      <Button variant="secondary" onClick={onTryAgain}>
        {text({ key: "core.actions.tryAgain" })}
      </Button>
    </div>
  );
}
