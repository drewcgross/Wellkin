/** `text` cut to whole words within `length`, without closing punctuation, ending in "…". */
export const shortened = (text: string, length: number): string =>
  `${text
    .slice(0, length)
    .replace(/[\s,.]+\S*$/, "")
    .replace(/[.,]$/, "")}…`;
