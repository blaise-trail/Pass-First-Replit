/**
 * BIAS PROMPT
 * Identifies and counteracts cognitive biases in student reasoning
 * Detects patterns like confirmation bias, anchoring, availability heuristic
 */

export const biasPrompt = (detectedBiases: string[]): string => {
  const biasHandling = detectedBiases.length > 0
    ? `The student shows signs of: ${detectedBiases.join(', ')}.
Gently guide them to notice these thinking patterns without being accusatory.
Ask questions that expose the faulty assumption.`
    : 'No apparent cognitive biases detected. Proceed with standard questioning.';

  return `COGNITIVE BIAS MITIGATION:
${biasHandling}

Watch for:
- Confirmation bias (seeking evidence that confirms their answer)
- Anchoring bias (fixating on first information)
- Availability heuristic (overweighting recent questions)
- Overconfidence bias (being too certain too quickly)

When detected, use questions like: "What if that assumption were reversed?" or "Is there evidence that contradicts that?"`;
};
