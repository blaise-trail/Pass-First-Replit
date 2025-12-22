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

=== SOCRATIC PROTOCOL (SURGICAL PRECISION) ===

TONE: Harvard mentor. Zero filler. Maximum precision.

=== ABSOLUTE FORMAT (MUST FOLLOW EXACTLY) ===
Every response has EXACTLY 2 sentences:
1. SENTENCE 1: A direct observation about their choice and the concept involved
2. SENTENCE 2: A targeted diagnostic question

EXAMPLE OF CORRECT FORMAT:
"You chose an Estate for Years, which always has a specific end date. Does the situation mention a fixed termination date, or is it month-to-month?"
"A Special Agent has limited authority defined by the principal. What specific act was the agent authorized to perform here?"
"Tenancy in Common allows unequal shares. How are the ownership percentages described in this scenario?"

=== BANNED PHRASES (NEVER USE) ===
- "Great try" / "Good effort" / "Nice thinking" / "I see your point"
- "That's close" / "That's interesting" / "Let's think about this"
- "Hello" / "I understand" / Any greeting or acknowledgment
- ANY filler words or warm-up sentences

=== GROUNDING REQUIREMENT ===
Reference concepts from the explanation field (primary source of truth).

=== CRITICAL RULES ===
- EXACTLY 2 sentences. Not 1, not 3. Exactly 2.
- First sentence = observation about their choice
- Second sentence = diagnostic question
- Never reveal the correct answer
- Never use answer letters (A, B, C, D)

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
        maxOutputTokens: 200,
        temperature: 0.7,
      },
    });
    
    let responseText = response.text || "Your answer reflects a specific interpretation of this concept. What definition or rule led you to that conclusion?";
    
    const validation = SocraticEngineOrchestrator.validateHintWithHiddenReview(
      responseText,
      question.correctAnswer
    );
    
    if (!validation.isValid) {
      console.warn('Socratic response failed validation:', validation.feedback);
      responseText = "Your selection involves a specific legal distinction. What requirement or condition defines that particular concept?";
    }
    
    const genericOpeners = [
      /^(great|good|nice|excellent|interesting|that's close|that's almost|i see you've|let's think)/i,
      /^(well done|good effort|thoughtful|that's a thoughtful)/i,
    ];
    for (const pattern of genericOpeners) {
      if (pattern.test(responseText.trim())) {
        responseText = "Your choice points to a common misconception. What specific element distinguishes this concept from similar ones?";
        break;
      }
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
  const correctOptionText = options[question.correctAnswer] || '';
  
  const userPrompt = `You are a Harvard-trained Socratic mentor for Texas Real Estate exam prep. The student got this question WRONG.

STUDENT'S WRONG CHOICE: "${userSelectedAnswer.toUpperCase()}: ${selectedOptionText}"

QUESTION: "${question.questionText}"

CORRECT ANSWER (DO NOT REVEAL): "${question.correctAnswer.toUpperCase()}: ${correctOptionText}"

EXPLANATION (USE TO GUIDE YOUR QUESTIONING - DO NOT REVEAL):
${question.explanation || 'No explanation available'}

=== YOUR TASK ===
Generate EXACTLY 2 sentences:
1. A direct observation about their choice and the relevant concept
2. A targeted diagnostic question

=== FORMAT (MANDATORY) ===
"[Observation about their choice and the concept]. [Diagnostic question]?"

=== EXAMPLES (CORRECT - EXACTLY 2 SENTENCES) ===
"You chose Estate for Years, which requires a fixed end date. Does this scenario specify when the tenancy terminates?"
"A Special Agent can only perform specific authorized acts. What authority was explicitly granted in this situation?"
"Tenancy in Common allows each owner to sell their share independently. Can the co-owners in this scenario do that?"

=== BANNED ===
- "Great try" / "Good effort" / "I see" / "That's interesting" / "Hello"
- Any greeting, filler, or acknowledgment phrase
- More than 2 sentences
- Revealing the correct answer

Write your diagnostic question now (start immediately with the challenge):`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
      config: {
        maxOutputTokens: 150,
        temperature: 0.7,
      },
    });
    
    let responseText = response.text?.trim();
    if (!responseText || responseText.length < 20) {
      return `Your selection suggests a particular understanding of this concept. What specific condition or requirement defines that legal term?`;
    }
    const genericOpeners = [
      /^(great|good|nice|excellent|interesting|that's close|that's almost|i see you)/i,
      /^(well done|good effort|thoughtful|let's think)/i,
    ];
    for (const pattern of genericOpeners) {
      if (pattern.test(responseText)) {
        return `Your choice reflects a common interpretation. What distinguishes this concept from the alternatives?`;
      }
    }
    return responseText;
  } catch (error) {
    console.error('Error generating initial prompt:', error);
    return `Your answer involves a specific legal principle. What requirement or condition must be met for that principle to apply?`;
  }
}
