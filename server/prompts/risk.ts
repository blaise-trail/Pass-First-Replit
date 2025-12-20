/**
 * RISK PROMPT
 * Uses Heat Map accuracy to determine hint depth
 * Provides 'Foundational' hints when accuracy < 60% (Red Zone)
 */

export const riskPrompt = (riskFactors: {
  topicAccuracy?: number;
  frequentlyMissed: boolean;
  commonMisconceptions: string[];
  criticalConcept: boolean;
}): string => {
  const accuracy = riskFactors.topicAccuracy || 50;
  
  const hintStrategy = accuracy < 60
    ? 'RED ZONE: Start with core definition, then apply to scenario.'
    : accuracy < 75
    ? 'AMBER: Clarify the confusing concept vs similar one.'
    : 'GREEN: Ask about statutory nuances and exceptions.';

  return `HEAT MAP: ${hintStrategy}`;
};
