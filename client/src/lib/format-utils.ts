/**
 * Format utility functions for displaying database values as human-readable text
 */

/**
 * Convert database slugs to human-readable titles
 * Examples:
 *   "real_estate_practice" → "Real Estate Practice"
 *   "risk_management" → "Risk Management"
 *   "forms_of_ownership" → "Forms Of Ownership"
 *   "limited_partnership" → "Limited Partnership"
 *   "IV" → "IV" (Roman numerals stay uppercase)
 */
export function formatSlug(slug: string | null | undefined): string {
  if (!slug) return '';

  // Replace underscores with spaces
  let formatted = slug.replace(/_/g, ' ');

  // Split into words
  const words = formatted.split(/\s+/);

  // Title case each word, but keep Roman numerals in all caps
  const titleCased = words.map(word => {
    // Check if word is a Roman numeral (I, II, III, IV, V, VI, VII, VIII, etc.)
    if (/^[ivxlcdm]+$/i.test(word) && word.length <= 4) {
      return word.toUpperCase();
    }
    // Title case: capitalize first letter, lowercase rest
    return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
  });

  return titleCased.join(' ');
}

/**
 * Format section/subsection codes for display
 * Examples:
 *   "V" → "Section V"
 *   "V.D" → "V.D"
 *   "III.A" → "III.A"
 */
export function formatSectionCode(code: string | null | undefined): string {
  if (!code) return '';
  return code.trim().toUpperCase();
}

/**
 * Combine section name and topic for display
 * Used in heat map and practice pages
 */
export function formatSectionTopic(section: string, topic?: string): string {
  const formatted = formatSlug(section);
  if (topic) {
    const topicFormatted = formatSlug(topic);
    return `${formatted} - ${topicFormatted}`;
  }
  return formatted;
}
