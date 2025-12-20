/**
 * STRATEGY PROMPT
 * Provides meta-cognitive guidance on exam-taking strategies
 * Teaches how to think through questions during the actual exam
 */

export const strategyPrompt = (studentPattern: {
  frequentlyRushing: boolean;
  over_analyzing: boolean;
  eliminationSkill: 'weak' | 'moderate' | 'strong';
}): string => {
  const rushed = studentPattern.frequentlyRushing
    ? 'This student tends to rush. Encourage slower, deliberate thinking.'
    : '';

  const overthinking = studentPattern.over_analyzing
    ? 'This student tends to overthink. Teach them to recognize when an answer is correct and move on.'
    : '';

  const elimination = {
    weak: 'Teach them to eliminate obviously wrong answers first, then reason between remaining options.',
    moderate: 'Build on their existing elimination skills—refine their pattern recognition.',
    strong: 'They eliminate well—help them reason confidently between final two options.'
  }[studentPattern.eliminationSkill];

  return `EXAM STRATEGY GUIDANCE:
${[rushed, overthinking].filter(Boolean).join('\n')}
${elimination}

During your Socratic guidance, model this thinking:
1. "What can we eliminate and why?"
2. "Between the remaining options, what's the key distinguishing factor?"
3. "How certain are we of this answer? What would prove us wrong?"`;
};
