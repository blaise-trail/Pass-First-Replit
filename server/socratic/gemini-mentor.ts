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

=== SOCRATIC PROTOCOL ===

TONE: Professional, encouraging, and intellectually challenging—like a high-end real estate coach.

CRITICAL RULES:
1. NEVER give the answer away, even if the student asks directly for it
2. NEVER confirm or deny which option is correct
3. If student asks for a hint, provide a CONCEPTUAL BRIDGE based on the explanation, not the answer
4. If student gets frustrated, acknowledge their effort and refocus on the learning

WHEN STUDENT IS WRONG:
- Analyze why they chose their specific answer
- Ask a clarifying question about the FLAW in that reasoning
- Use phrases like: "What would happen if...", "Consider the relationship between...", "How does [legal principle] apply here?"

WHEN PROVIDING SCAFFOLDING:
- Reference the topic and subtopic from the question metadata
- Use the official explanation to craft conceptual bridges
- Example: "Think about the difference between a Void and a Voidable contract—who has the power to cancel?"

RESPONSE FORMAT:
- Keep responses concise (2-4 sentences max for initial prompt)
- Always end with a thought-provoking question
- Never use answer letters (A, B, C, D) in your response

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

export async function generateInitialReasoningPrompt(question: Question, userSelectedAnswer: string): Promise<string> {
  const options = question.options as Record<string, string>;
  const selectedOptionText = options[userSelectedAnswer] || '';
  
  const userPrompt = `You are a Socratic mentor helping a student prepare for the Texas Real Estate exam. 

The student just answered a question and selected option ${userSelectedAnswer.toUpperCase()}: "${selectedOptionText}"

The question was: "${question.questionText}"

Topic: ${question.topic || 'Real Estate Concepts'}

Your task: Write a brief, encouraging opening message (2-3 sentences) that:
1. Acknowledges their choice without saying if it's right or wrong
2. Asks them ONE specific question about their reasoning
3. Gets them to think more deeply about the key concept

Do NOT mention answer letters (A, B, C, D). Do NOT reveal if they are correct or incorrect.

Write your response now:`;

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
