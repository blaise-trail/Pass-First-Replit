/**
 * RISK PROMPT
 * Identifies misconceptions that could cause exam failure
 * Focuses on high-stakes, commonly-missed concepts
 */

export const riskPrompt = (riskFactors: {
  frequentlyMissed: boolean;
  commonMisconceptions: string[];
  criticalConcept: boolean;
}): string => {
  const riskLevel = riskFactors.criticalConcept
    ? 'CRITICAL - This is a test-breaking misconception'
    : riskFactors.frequentlyMissed
    ? 'HIGH - This trips up many test-takers'
    : 'MODERATE - Worth clarifying';

  const misconceptionWarning = riskFactors.commonMisconceptions.length > 0
    ? `Common wrong thinking on this topic:
${riskFactors.commonMisconceptions.map((m, i) => `${i + 1}. ${m}`).join('\n')}

If you detect these patterns, address them directly.`
    : '';

  return `RISK ASSESSMENT: ${riskLevel}

${misconceptionWarning}

Your guidance should:
1. Anticipate the wrong answers this student might naturally gravitate toward
2. Ask questions that reveal why those wrong answers are wrong
3. Strengthen the correct reasoning path`;
};
