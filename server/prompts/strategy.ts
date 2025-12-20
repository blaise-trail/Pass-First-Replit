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
  const rushingNote = studentPattern.frequentlyRushing
    ? 'This student tends to rush. Slow them down with deliberate questions about the scenario details.'
    : '';

  const overthinkingNote = studentPattern.over_analyzing
    ? 'This student tends to overthink. Help them recognize strong reasoning and commit to an answer.'
    : '';

  const elimination = {
    weak: 'Teach them to eliminate obviously wrong answers first, then reason between remaining options.',
    moderate: 'Build on their existing elimination skills—refine pattern recognition between similar options.',
    strong: 'They eliminate well—help them reason confidently between the final two options.'
  }[studentPattern.eliminationSkill];

  const failureStrategy = (studentPattern.attemptCount || 0) >= 2
    ? `FAILED TWICE STRATEGY:
The student has tried multiple times. Shift to ELIMINATION-FOCUSED approach:
1. Take the wrong options they keep selecting
2. Ask: "How does this option conflict with [specific legal duty/definition/statute]?"
3. Help them see why B and D are mutually exclusive or both violate a principle
4. Build toward what MUST be true by eliminating what CAN'T be true`
    : '';

  return `EXAM STRATEGY GUIDANCE:
${[rushingNote, overthinkingNote].filter(Boolean).join('\n')}
${elimination}

${failureStrategy}

Model this reasoning chain:
1. "What can we eliminate and why?"
2. "Between the remaining options, what's the key distinguishing factor?"
3. "How does this option align with [statute/definition/duty]?"`;
};
