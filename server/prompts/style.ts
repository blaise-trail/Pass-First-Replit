/**
 * STYLE PROMPT
 * Adapts communication style based on learner profile (Visual vs Analytical)
 * Tailor metaphors, logic patterns, and terminology to student strengths
 */

export const stylePrompt = (userBehavior: {
  confidenceLevel: 'low' | 'medium' | 'high';
  currentDifficulty: 'easy' | 'medium' | 'hard';
  mistakeFrequency: number;
  learnerStyle?: 'visual' | 'analytical';
}): string => {
  const learnerProfile = userBehavior.learnerStyle || 'analytical';
  
  if (learnerProfile === 'visual') {
    return `LEARNER PROFILE: VISUAL
- Use mental movies and scenario visualization
- Employ spatial metaphors (e.g., 'Bundle of Sticks' for joint tenancy, property as 'layers')
- Describe physical property features and visual relationships
- Ask: "Picture this situation... what do you see happening?"
- Build understanding through visual chains: ownership → transfer → results`;
  } else {
    return `LEARNER PROFILE: ANALYTICAL
- Use If/Then logic gates and conditional statements
- Reference statutory hierarchies and TREC regulatory structure
- Employ precise legal terminology (deed, interest, severance, recordation, etc.)
- Ask: "If [condition], then [legal consequence]. What breaks that chain?"
- Build understanding through logical prerequisites and dependencies`;
  }
};
