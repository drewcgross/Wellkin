export interface EntryButtonProps {
  entryKey: string;
  /** The entry's wording as it reads, already rendered. */
  shown: string;
  /** Names the wording, for a control beside the button that it describes. */
  shownId?: string | undefined;
  onEdit: (key: string) => void;
  /** Told the key while the button is pointed at or focused, and null once it isn't. */
  onPoint: (key: string | null) => void;
}

/**
 * One content entry in the page editor's list, opening the editor: its wording, then its key as
 * secondary text. Long wording and keys are cut short, never broken mid-key; the whole of each
 * shows on hover and is the button's accessible name.
 */
export function EntryButton({ entryKey, shown, shownId, onEdit, onPoint }: EntryButtonProps) {
  return (
    <button
      type="button"
      onClick={() => onEdit(entryKey)}
      onPointerEnter={() => onPoint(entryKey)}
      onPointerLeave={() => onPoint(null)}
      onFocus={() => onPoint(entryKey)}
      onBlur={() => onPoint(null)}
      className="hover:bg-selected/50 flex min-h-11 w-full min-w-0 flex-1 flex-col items-start rounded-md px-2 py-1 text-left"
    >
      <span id={shownId} title={shown} className="line-clamp-2 w-full text-sm">
        {shown}
      </span>
      <span title={entryKey} className="text-text-muted w-full truncate text-xs">
        {entryKey}
      </span>
    </button>
  );
}
