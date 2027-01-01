// Small text helper shared by the program search and the eval keyword check.

/**
 * Makes Arabic/English text easier to compare:
 * "الأعمالُ" and "الاعمال" should count as the same word, and "١٨" the same as "18".
 */
export function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .replace(/[\u064B-\u0652\u0640]/g, "") // drop diacritics (tashkeel) and tatweel "ـ"
    .replace(/[أإآ]/g, "ا") // all alef forms -> ا
    .replace(/ى/g, "ي") // alef maqsura -> ي
    .replace(/ة/g, "ه") // ta marbuta -> ه
    .replace(/[٠-٩]/g, (digit) => String(digit.charCodeAt(0) - 0x0660)) // ١٢٣ -> 123
    .replace(/[‘’]/g, "'"); // curly apostrophes -> ' (so "couldn’t" matches "couldn't")
}
