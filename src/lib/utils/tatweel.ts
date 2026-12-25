/**
 * Arabic tatweel, placed the way the app places it on cards.
 *
 * A port of `ArabicKashida.elongate` in the app
 * (lib/core/utils/arabic_kashida.dart). Same rules: a stroke only goes where
 * two letters already join, at the last join of a word, and never inside لا.
 * Headings and short labels only, never something a guest typed.
 */
const TATWEEL = '\u0640';
const MARK = /[\u0610-\u061a\u064b-\u065f\u0670]/;
/** Joins to the letter before it. */
const JOINS_BACK = /[\u0622-\u063a\u0640-\u064a\u0671-\u06d3]/;
/** …and also to the letter after it: everything but ا د ذ ر ز و ة ى ء. */
const JOINS_ON = /[\u0626\u0628\u062a-\u062e\u0633-\u063a\u0640-\u0647\u064a]/;
const ALEF = /[\u0622\u0623\u0625\u0627\u0671]/;
const LAM = '\u0644';
const PER_SLOT = 40;

function slotsIn(word: string): number[] {
  const slots: number[] = [];
  for (let i = word.length - 1; i > 0; i--) {
    if (MARK.test(word[i]!) || !JOINS_BACK.test(word[i]!)) continue;
    let p = i - 1;
    while (p >= 0 && MARK.test(word[p]!)) p--;
    if (p < 0 || !JOINS_ON.test(word[p]!)) continue;
    if (word[p] === LAM && ALEF.test(word[i]!)) continue;
    if (slots.length && slots[slots.length - 1]! - i < 2) continue;
    slots.push(i);
  }
  return slots;
}

/** [text] with [count] strokes shared between its words, longer words first. */
export function tatweel(text: string, count: number): string {
  const parts = text.split(/(\s+)/);
  const words = parts
    .map((part, at) => ({
      at,
      slots: slotsIn(part),
      weight: Math.max(1, part.split('').filter((c) => JOINS_BACK.test(c) && !MARK.test(c)).length),
      given: 0
    }))
    .filter((w) => w.slots.length);
  if (!words.length) return text;

  for (let n = 0; n < count; n++) {
    words.reduce((a, b) => ((b.given + 1) / b.weight < (a.given + 1) / a.weight ? b : a)).given++;
  }
  for (const { at, slots, given } of words) {
    const strokes = new Map<number, number>();
    for (let n = 0; n < given; n++) {
      const slot = slots[Math.floor(n / PER_SLOT) % slots.length]!;
      strokes.set(slot, (strokes.get(slot) ?? 0) + 1);
    }
    parts[at] = parts[at]!
      .split('')
      .map((c, i) => TATWEEL.repeat(strokes.get(i) ?? 0) + c)
      .join('');
  }
  return parts.join('');
}
