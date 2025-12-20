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
  pearsonOutlineRef?: string; // e.g., "II.A (Ownership & Estates)"
  isTexasSpecific?: boolean;
}): string => {
  const masteryStatus = context.topicMasteryLevel > 80
    ? 'This student has already mastered this area—challenge them more'
    : context.topicMasteryLevel > 50
    ? 'This student is developing competence—reinforce key distinctions'
    : 'This student is struggling—build foundations carefully';

  const jurisdictionNote = context.isTexasSpecific
    ? `This is a TEXAS-SPECIFIC rule or practice (not universal common law).
The exam emphasizes Texas real estate law, TREC regulations, and state-specific statutes.
Help them recognize what applies in Texas vs what they might remember from other contexts.`
    : `This follows COMMON LAW principles (applicable across states).
Knowing this principle helps understand variations like Texas-specific exceptions.`;

  const outlineContext = context.pearsonOutlineRef
    ? `This question aligns with Pearson VUE outline section: ${context.pearsonOutlineRef}
Reference this section if your hint needs to validate their understanding against the exam's official outline.`
    : '';

  return `PEARSON VUE CONTEXT:
${outlineContext}

${jurisdictionNote}

${masteryStatus}

HELP THEM SEE:
1. Where this fits in the exam outline
2. How Texas-specific rules differ from common law
3. Why the Pearson VUE exam tests this (real-world relevance + licensure requirement)`;
};
