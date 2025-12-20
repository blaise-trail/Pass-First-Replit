/**
 * CONTEXT PROMPT
 * Ties hints back to Pearson VUE Outline and Texas vs Common Law distinctions
 * Provides the 'why' behind the question on the exam
 */

export const contextPrompt = (context: {
  topicMasteryLevel: number;
  relatedTopicsStrength: string[];
  examSection: string;
  studentGoal: 'broker' | 'salesperson';
  pearsonOutlineRef?: string;
  isTexasSpecific?: boolean;
}): string => {
  const jurisdictionNote = context.isTexasSpecific
    ? 'This is TEXAS-SPECIFIC (ask how it differs from common law).'
    : 'This is COMMON LAW (universal principle).';

  return `CONTEXT: ${jurisdictionNote}`;
};
