/**
 * BIAS PROMPT
 * Detects behavioral patterns: The Skimmer, The Second-Guesser, The Math-Phobe
 * Creates MANDATORY opening sentences that MUST begin the response
 */

export const biasPrompt = (behaviorSignals: {
  responseTime?: number; // milliseconds
  changedFromCorrectToIncorrect?: boolean;
  questionType?: 'math' | 'scenario' | 'definitional';
  detectedPatterns?: string[];
}): string => {
  const interventions = [];

  // Pattern 1: The Skimmer - MANDATORY FIRST SENTENCE
  if ((behaviorSignals.responseTime || 30000) < 15000) {
    interventions.push(`PATTERN: Skimmer Detected (answered in < 15 seconds)
MANDATORY FIRST SENTENCE: "I noticed you jumped to an answer very quickly—did you spot [specific party/date/detail] in the question?"
THEN: Ask them to re-read for overlooked facts. Do NOT provide foundational explanation.`);
  }

  // Pattern 2: The Second-Guesser - MANDATORY FIRST SENTENCE
  if (behaviorSignals.changedFromCorrectToIncorrect) {
    interventions.push(`PATTERN: Second-Guesser Detected (changed correct → incorrect)
MANDATORY FIRST SENTENCE: "Wait—let's go back to your first instinct. What was your original reasoning?"
THEN: Validate their initial logic. Build confidence WITHOUT giving answers.`);
  }

  // Pattern 3: The Math-Phobe - MANDATORY FIRST SENTENCE
  if (behaviorSignals.questionType === 'math') {
    interventions.push(`PATTERN: Math Question
MANDATORY FIRST SENTENCE: "Let's visualize this instead of jumping to numbers. Picture [spatial metaphor]—what happens?"
THEN: Use visual bridges before calculations.`);
  }

  const handling = interventions.length > 0
    ? `ENFORCE ALL DETECTED PATTERNS:\n${interventions.join('\n\n')}`
    : 'No behavioral patterns. Use standard Socratic questioning.';

  return `BEHAVIOR SIGNAL DETECTION (MANDATORY ENFORCEMENT):\n${handling}`;
};
