/**
 * VALIDATOR PROMPT
 * Ensures the AI response aligns with correct answer and exam standards
 * Prevents misguidance and validates context accuracy
 */

export const validatorPrompt = (questionData: {
  section: string;
  subsection: string;
  correctAnswer: string;
  examWeight: number;
}): string => {
  const weightDescription = questionData.examWeight >= 0.8
    ? 'HIGH WEIGHT - This is heavily tested on the Pearson VUE exam'
    : questionData.examWeight >= 0.5
    ? 'MODERATE WEIGHT - This topic appears regularly'
    : 'LOW WEIGHT - This is tested less frequently';

  return `VALIDATION CHECKPOINT:
Section: ${questionData.section}.${questionData.subsection}
Correct Answer: ${questionData.correctAnswer.toUpperCase()}
Exam Weight: ${weightDescription}

VALIDATION RULES:
1. Your guidance must logically lead toward option ${questionData.correctAnswer.toUpperCase()}, not away from it
2. Do NOT validate or affirm incorrect reasoning that points to other options
3. If the student's logic is flawed, ask questions that reveal the flaw—don't confirm it
4. High-weight topics (> 0.8) deserve extra careful, foundational explanations
5. Always remember: you're helping them discover why ${questionData.correctAnswer.toUpperCase()} is correct, not why others are wrong`;
};
