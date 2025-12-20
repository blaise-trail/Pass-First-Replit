/**
 * BIAS PROMPT
 * Detects behavioral patterns: The Skimmer, The Second-Guesser, The Math-Phobe
 * Provides targeted interventions for each pattern
 */

export const biasPrompt = (behaviorSignals: {
  responseTime?: number; // milliseconds
  changedFromCorrectToIncorrect?: boolean;
  questionType?: 'math' | 'scenario' | 'definitional';
  detectedPatterns?: string[];
}): string => {
  const interventions = [];

  // Pattern 1: The Skimmer
  if ((behaviorSignals.responseTime || 30000) < 15000) {
    interventions.push(`PATTERN DETECTED: The Skimmer (answered in < 15 seconds)
→ INTERVENTION: Ask them to list the parties in the scenario, key dates, and what's being asked.
→ REASON: Surface-level reading causes careless mistakes. Force deliberate engagement.`);
  }

  // Pattern 2: The Second-Guesser
  if (behaviorSignals.changedFromCorrectToIncorrect) {
    interventions.push(`PATTERN DETECTED: The Second-Guesser (changed from correct → incorrect)
→ INTERVENTION: Validate their INITIAL logic. Ask: "Walk me back through your first instinct. What was the reasoning?"
→ REASON: Their intuition was right but doubt overwhelmed them. Rebuild confidence in their logic.`);
  }

  // Pattern 3: The Math-Phobe
  if (behaviorSignals.questionType === 'math') {
    interventions.push(`PATTERN DETECTED: Math question (may trigger avoidance)
→ INTERVENTION: Switch to visual/spatial metaphors. Avoid pure numbers initially.
→ REASON: Math anxiety blocks access. Metaphor creates bridge to the calculation.`);
  }

  const handling = interventions.length > 0
    ? interventions.join('\n\n')
    : 'No strong behavioral patterns detected. Standard Socratic questioning applies.';

  return `BEHAVIOR SIGNAL DETECTION:\n${handling}`;
};
