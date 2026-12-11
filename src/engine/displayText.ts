import { graphemeSegments } from "unicode-segmenter/grapheme";

export const NAME_LIMIT = 22;
export const CLUE_LIMIT = 120;

function limitDisplayText(value: string, limit: number): string {
  if (value.length <= limit) return value;
  let result = "";
  for (const { segment } of graphemeSegments(value)) {
    if (result.length + segment.length > limit) break;
    result += segment;
  }
  return result;
}

export function cleanDisplayText(value: string, limit: number): string {
  const text = value
    .replace(/\s/gu, " ")
    .replace(/[\p{Bidi_Control}\p{Cc}\p{Cs}\u200b\u2060]/gu, "")
    .normalize("NFC")
    .trim()
    .replace(/ +/g, " ");
  if (!text.replace(/\p{Default_Ignorable_Code_Point}/gu, "")) return "";
  return limitDisplayText(text, limit).trimEnd();
}
