/**
 * CONTEXT PROMPT
 * Provides exam-wide and student-specific context
 * Helps mentor understand where this question fits in the bigger picture
 */

export const contextPrompt = (context: {
  topicMasteryLevel: number; // 0-100
  relatedTopicsStrength: string[];
  examSection: string;
  studentGoal: 'broker' | 'salesperson';
}): string => {
  const masteryStatus = context.topicMasteryLevel > 80
    ? 'This student has already mastered this area—challenge them more'
    : context.topicMasteryLevel > 50
    ? 'This student is developing competence—reinforce key distinctions'
    : 'This student is struggling—build foundations carefully';

  return `BROADER CONTEXT:
- ${masteryStatus}
- Related strengths: ${context.relatedTopicsStrength.join(', ') || 'none yet'}
- Exam section: ${context.examSection}
- Student is preparing for: ${context.studentGoal} license

Help them see how this question connects to:
1. Other topics they've mastered
2. Real-world application in Texas real estate
3. Why the Pearson VUE exam tests this specific concept`;
};
