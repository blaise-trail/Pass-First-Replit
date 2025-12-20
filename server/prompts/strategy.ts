/**
 * STRATEGY PROMPT
 * Provides elimination strategy when student has failed the question multiple times
 * Focuses on exposing logical conflicts in wrong answer choices
 */

export const strategyPrompt = (studentPattern: {
  frequentlyRushing: boolean;
  over_analyzing: boolean;
  eliminationSkill: 'weak' | 'moderate' | 'strong';
  attemptCount?: number;
  wrongOptions?: { letter: string; text: string }[];
}): string => {
  const rushingNote = studentPattern.frequentlyRushing ? 'Ask: "What details did you skip?"' : '';
  const overthinkingNote = studentPattern.over_analyzing ? 'Affirm their strong reasoning and push to decision.' : '';

  const elimination = {
    weak: "Ask: \"Which option clearly violates the rule?\"",
    moderate: "Ask: \"How do these two options differ?\"",
    strong: "Ask: \"What's the statutory distinction?\""
  }[studentPattern.eliminationSkill];

  const failureStrategy = (studentPattern.attemptCount || 0) >= 2
    ? 'SHIFT TO ELIMINATION: "What eliminates B and D? What must be true?"'
    : '';

  return `STRATEGY: ${[rushingNote, overthinkingNote].filter(Boolean).join(' | ')}
${elimination}
${failureStrategy}`;
};
