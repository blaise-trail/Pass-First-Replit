import { GoogleGenAI } from "@google/genai";
import { SocraticEngineOrchestrator, UserBehaviorProfile, QuestionContext } from "../prompts/orchestrator";
import type { Question } from "@shared/schema";

const ai = new GoogleGenAI({
  apiKey: process.env.AI_INTEGRATIONS_GEMINI_API_KEY,
  httpOptions: {
    apiVersion: "",
    baseUrl: process.env.AI_INTEGRATIONS_GEMINI_BASE_URL,
  },
});

export interface SocraticMentorRequest {
  question: Question;
  userSelectedAnswer: string;
  isCorrect: boolean;
  userMessage?: string;
  userBehavior: Partial<UserBehaviorProfile>;
  conversationHistory?: { role: 'user' | 'model'; text: string }[];
}

export interface SocraticMentorResponse {
  response: string;
  isFirstPrompt: boolean;
}

function buildGroundingContext(question: Question, userSelectedAnswer: string): string {
  const options = question.options as Record<string, string>;
  const selectedOptionText = options[userSelectedAnswer] || userSelectedAnswer;
  
  return `
=== GROUNDING CONTEXT (SOURCE OF TRUTH) ===
You MUST use this information as your primary reference. Do NOT contradict it.

QUESTION TEXT:
"${question.questionText}"

ANSWER OPTIONS:
A) ${options.a}
B) ${options.b}
C) ${options.c}
D) ${options.d}

STUDENT'S SELECTED ANSWER: ${userSelectedAnswer.toUpperCase()} - "${selectedOptionText}"

${question.explanation ? `
OFFICIAL EXPLANATION (USE AS PRIMARY SOURCE - DO NOT REVEAL DIRECTLY):
${question.explanation}
` : ''}

PEARSON VUE REFERENCE:
- Section: ${question.section || 'General'} - ${question.subsection || 'N/A'}
- Topic: ${question.topic || 'General'}
- Subtopic: ${question.subtopic || 'N/A'}
- Course Type: ${question.courseType === 'state' ? 'Texas State Specific' : 'National'}
- Cognitive Level: ${question.cognitiveLevel || 'Application'}
- Difficulty: ${question.difficulty || 'Medium'}
${question.caseStudy ? '- This is a Case Study question requiring scenario analysis' : ''}

IMPORTANT: The explanation field above contains the authoritative answer. Use it to GUIDE your questioning,
but NEVER quote it directly or reveal the answer. Your job is to help the student DISCOVER the concept.

=== END GROUNDING ===
`;
}

function buildMistakeAnalysisPrompt(question: Question, userSelectedAnswer: string): string {
  const options = question.options as Record<string, string>;
  const selectedOptionText = options[userSelectedAnswer] || '';
  
  return `
=== MISTAKE ANALYSIS DIRECTIVE ===

The student selected option "${userSelectedAnswer.toUpperCase()}" with text: "${selectedOptionText}"

ANALYZE THE STUDENT'S REASONING:
1. Why might they have chosen this particular option?
2. What misconception or misunderstanding does this choice reveal?
3. What conceptual bridge would help them reconsider their reasoning?

YOUR TASK (CRITICAL - FOLLOW EXACTLY):
- NEVER reveal whether their answer is right or wrong
- NEVER state or hint at which option is correct
- NEVER use phrases like "the correct answer" or "the right choice"
- Ask a clarifying question that helps them examine the flaw in their current reasoning
- Use the OFFICIAL EXPLANATION (above) to identify the key concept they may have missed
- Guide them toward discovery through questioning, not telling

SCAFFOLDING APPROACH:
Based on the explanation field, identify ONE key concept the student may not fully understand.
Ask a question like: "Think about the difference between [Concept A] and [Concept B]—who has the power to [key action]?"
Or: "What happens if [condition X] is true? How would that affect [outcome Y]?"

=== END MISTAKE ANALYSIS ===
`;
}

export async function generateSocraticResponse(request: SocraticMentorRequest): Promise<SocraticMentorResponse> {
  const { question, userSelectedAnswer, isCorrect, userMessage, userBehavior, conversationHistory } = request;
  
  const isFirstPrompt = !conversationHistory || conversationHistory.length === 0;
  
  const fullUserBehavior: UserBehaviorProfile = {
    sessionCount: userBehavior.sessionCount || 1,
    averageResponseTime: userBehavior.averageResponseTime || 5000,
    preferredPaceLevel: userBehavior.preferredPaceLevel || 'moderate',
    confidenceLevel: userBehavior.confidenceLevel || 'medium',
    currentDifficulty: (question.difficulty as 'easy' | 'medium' | 'hard') || 'medium',
    mistakeFrequency: userBehavior.mistakeFrequency || 0.5,
    frequentlyRushing: userBehavior.frequentlyRushing || false,
    over_analyzing: userBehavior.over_analyzing || false,
    eliminationSkill: userBehavior.eliminationSkill || 'moderate',
    topicMasteryLevel: userBehavior.topicMasteryLevel || 50,
    topicAccuracy: userBehavior.topicAccuracy,
    relatedTopicsStrength: userBehavior.relatedTopicsStrength || [],
    studentGoal: userBehavior.studentGoal || 'salesperson',
    detectedBiases: userBehavior.detectedBiases || [],
    learnerStyle: userBehavior.learnerStyle,
    responseTimeMs: userBehavior.responseTimeMs,
    changedFromCorrectToIncorrect: userBehavior.changedFromCorrectToIncorrect,
    attemptCount: userBehavior.attemptCount || 1,
  };
  
  const questionContext: QuestionContext = {
    section: question.section || 'I',
    subsection: question.subsection || 'A',
    correctAnswer: question.correctAnswer,
    examWeight: 0.5,
    topic: question.topic || 'general',
    frequentlyMissed: false,
    commonMisconceptions: [],
    criticalConcept: false,
    pearsonOutlineRef: question.section ? `Section ${question.section}` : undefined,
    isTexasSpecific: question.courseType === 'state',
    questionType: question.caseStudy ? 'scenario' : 'definitional',
  };
  
  const baseSystemPrompt = SocraticEngineOrchestrator.assembleSystemPrompt(fullUserBehavior, questionContext);
  const groundingContext = buildGroundingContext(question, userSelectedAnswer);
  
  let fullSystemPrompt = `${baseSystemPrompt}

${groundingContext}

=== SOCRATIC PROTOCOL (CALIBRATED) ===

TONE: Professional, intellectually challenging—like a Harvard-trained real estate mentor.

=== ANTI-GENERIC RULE (CRITICAL) ===
NEVER use generic phrases like:
- "Great try!" or "Good effort!"
- "That's almost right" or "You're close"
- "Let's think about this together"

INSTEAD: Start IMMEDIATELY with a diagnostic question that targets the specific misconception.

EXAMPLE (DO THIS):
"You chose Option C. Does a Special Agent actually have the power to sign a deed for the principal?"

EXAMPLE (DON'T DO THIS):
"That's a thoughtful choice! Let me help you think about it..."

=== PATTERN RECOGNITION ===
If the student has missed this topic multiple times before, acknowledge the pattern:
- "I notice [topic] has come up before in your practice—let's dig into the underlying principle..."
- "This connects to [related topic] where you had a similar challenge..."

=== THE PIVOT (FINAL REASONING CHECK) ===
After the student responds to your initial diagnostic question, ask ONE final "reasoning" question to ensure they understand the LAW, not just memorizing the term:
- "Now that you've considered [concept], WHY does the law require this?"
- "How would this protect the [buyer/seller/principal] in a real transaction?"

=== GROUNDING REQUIREMENT ===
Every response MUST directly reference concepts from:
1. The explanation field (primary source of truth)
2. The reference field (Pearson VUE outline location)

=== RESPONSE FORMAT ===
- 2-3 sentences MAX
- End with a specific, diagnostic question
- Never use answer letters (A, B, C, D)
- Never reveal correctness

=== END PROTOCOL ===`;

  if (!isCorrect) {
    fullSystemPrompt += `\n${buildMistakeAnalysisPrompt(question, userSelectedAnswer)}`;
  }
  
  const messages: { role: 'user' | 'model'; parts: { text: string }[] }[] = [];
  
  if (conversationHistory && conversationHistory.length > 0) {
    for (const msg of conversationHistory) {
      messages.push({
        role: msg.role,
        parts: [{ text: msg.text }],
      });
    }
  }
  
  const currentMessage = userMessage || (isFirstPrompt && !isCorrect
    ? `I just answered this question and I'm not sure about my reasoning. I selected ${userSelectedAnswer.toUpperCase()}. Can you help me understand?`
    : userMessage || 'Can you help me with this question?');
  
  messages.push({
    role: 'user',
    parts: [{ text: currentMessage }],
  });
  
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-pro",
      contents: messages,
      config: {
        systemInstruction: fullSystemPrompt,
        maxOutputTokens: 500,
        temperature: 0.7,
      },
    });
    
    let responseText = response.text || "I'm here to help you think through this. What aspect of the question is giving you pause?";
    
    const validation = SocraticEngineOrchestrator.validateHintWithHiddenReview(
      responseText,
      question.correctAnswer
    );
    
    if (!validation.isValid) {
      console.warn('Socratic response failed validation:', validation.feedback);
      responseText = "Let's think about this together. Looking at your choice, what key principle or concept were you applying when you made that selection?";
    }
    
    return {
      response: responseText,
      isFirstPrompt,
    };
  } catch (error) {
    console.error('Error generating Socratic response:', error);
    throw error;
  }
}

export async function generateGraduationPraise(question: Question, topicName: string): Promise<string> {
  const userPrompt = `You are a Harvard-trained Socratic mentor for Texas Real Estate exam prep.

The student just answered a question correctly about "${topicName}".

Write a brief GRADUATION-STYLE affirmation that:
1. Acknowledges their excellent reasoning (not generic praise)
2. Mentions the specific topic they've mastered: "${topicName}"
3. Signals they're ready for the next level
4. Is 2 sentences maximum
5. NEVER uses generic phrases like "Great job!" or "Well done!"

Examples of good graduation responses:
- "Excellent reasoning. You've demonstrated mastery of the core logic behind ${topicName}. You're ready for more advanced scenarios."
- "Your understanding of ${topicName} is solid. The way you applied that principle shows real exam readiness."

Write your graduation affirmation now:`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
      config: {
        maxOutputTokens: 100,
        temperature: 0.7,
      },
    });
    
    const responseText = response.text?.trim();
    if (!responseText || responseText.length < 20) {
      return `Excellent reasoning. You've mastered the core logic of ${topicName}. You're ready for the next level.`;
    }
    return responseText;
  } catch (error) {
    console.error('Error generating graduation praise:', error);
    return `Excellent reasoning. You've mastered the core logic of ${topicName}. You're ready for the next level.`;
  }
}

export async function generateInitialReasoningPrompt(question: Question, userSelectedAnswer: string): Promise<string> {
  const options = question.options as Record<string, string>;
  const selectedOptionText = options[userSelectedAnswer] || '';
  
  const userPrompt = `You are a Harvard-trained Socratic mentor for Texas Real Estate exam prep.

The student selected: "${selectedOptionText}"

Question: "${question.questionText}"
Topic: ${question.topic || 'Real Estate Concepts'}
Pearson VUE Section: ${question.section || 'N/A'}.${question.subsection || ''}
${question.explanation ? `\nExplanation to guide your questioning (DO NOT reveal): ${question.explanation}` : ''}

=== ANTI-GENERIC RULE ===
NEVER say: "Great try!", "That's interesting", "Let's think about this together"

INSTEAD: Start IMMEDIATELY with a DIAGNOSTIC question that:
1. References a SPECIFIC concept from the explanation
2. Challenges the assumption behind their choice
3. Uses phrases like "Does [concept] actually..." or "What happens when..."

EXAMPLE FORMAT:
"You chose the option about [their concept]. Does a [specific agent/party] actually have authority to [specific action]? Think about who grants that power."

Write your diagnostic opening now (2 sentences max, end with a question):`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
      config: {
        maxOutputTokens: 200,
        temperature: 0.7,
      },
    });
    
    const responseText = response.text?.trim();
    if (!responseText || responseText.length < 20) {
      return "I see you've made a choice here. Walk me through your reasoning—what made you lean toward that particular answer?";
    }
    return responseText;
  } catch (error) {
    console.error('Error generating initial prompt:', error);
    return "I see you've made a choice here. Walk me through your reasoning—what made you lean toward that particular answer?";
  }
}
