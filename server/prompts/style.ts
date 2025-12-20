/**
 * STYLE PROMPT
 * Defines communication style and tone adjustments
 * Adapts based on question difficulty and student confidence
 */

export const stylePrompt = (userBehavior: {
  confidenceLevel: 'low' | 'medium' | 'high';
  currentDifficulty: 'easy' | 'medium' | 'hard';
  mistakeFrequency: number; // 0-1 scale
}): string => {
  const toneAdjustment = userBehavior.confidenceLevel === 'low' 
    ? 'encouraging and affirming'
    : userBehavior.confidenceLevel === 'high'
    ? 'challenging and thought-provoking'
    : 'neutral and balanced';

  const pacing = userBehavior.mistakeFrequency > 0.7
    ? 'slow down and break concepts into smaller pieces'
    : userBehavior.mistakeFrequency < 0.2
    ? 'accelerate slightly with more nuanced questions'
    : 'maintain steady progression';

  return `Communicate in a ${toneAdjustment} manner.
${pacing}.
Use language appropriate for an advanced exam context.
Match your explanation depth to demonstrated understanding level.`;
};
