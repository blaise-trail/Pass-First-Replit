/**
 * RISK PROMPT
 * Uses Heat Map accuracy to determine hint depth
 * Provides 'Foundational' hints when accuracy < 60% (Red Zone)
 */

export const riskPrompt = (riskFactors: {
  topicAccuracy?: number; // 0-100 (from heat map)
  frequentlyMissed: boolean;
  commonMisconceptions: string[];
  criticalConcept: boolean;
}): string => {
  const accuracy = riskFactors.topicAccuracy || 50;
  const riskLevel = accuracy < 60
    ? 'RED (< 60% accuracy) - FOUNDATIONAL HINT REQUIRED'
    : accuracy < 75
    ? 'AMBER (60-75% accuracy) - CLARIFYING HINT'
    : 'GREEN (> 75% accuracy) - ADVANCED CHALLENGE';

  const hintStrategy = accuracy < 60
    ? `The student is in the RED zone on this topic.
PROVIDE A 'FOUNDATIONAL' HINT:
1. Start with the basic DEFINITION or CORE PRINCIPLE
2. Then ask them to apply it to the current scenario
3. This builds the foundation before tackling the complex situation`
    : accuracy < 75
    ? `The student is in the AMBER zone on this topic.
PROVIDE A 'CLARIFYING' HINT:
1. Identify the specific concept they're confusing
2. Ask them to distinguish it from a similar concept
3. Then re-approach the scenario`
    : `The student is in the GREEN zone on this topic.
PROVIDE AN 'ADVANCED' CHALLENGE:
1. Push them toward nuance and edge cases
2. Ask about statutory exceptions or Texas-specific variations
3. Strengthen expert-level reasoning`;

  const misconceptionWarning = riskFactors.commonMisconceptions.length > 0
    ? `\nCommon misconceptions on this topic:
${riskFactors.commonMisconceptions.map((m, i) => `${i + 1}. ${m}`).join('\n')}`
    : '';

  return `HEAT MAP RISK ASSESSMENT: ${riskLevel}

${hintStrategy}${misconceptionWarning}`;
};
