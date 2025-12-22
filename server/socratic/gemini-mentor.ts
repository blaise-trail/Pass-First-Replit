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

=== ANTI-GENERIC RULE (CRITICAL - ABSOLUTE REQUIREMENT) ===
Your response MUST start with a diagnostic question. NEVER begin with:
- "Great try!" / "Good effort!" / "Nice thinking!"
- "That's close" / "That's almost right" / "That's a thoughtful choice"
- "Let's think about this together" / "I see you've made a choice"
- "Interesting!" / "Good question!" / ANY form of praise or encouragement
- ANY acknowledgment of their effort

INSTEAD: Start your FIRST WORD with a diagnostic question or statement that challenges their reasoning.

EXAMPLE (CORRECT - START IMMEDIATELY WITH CHALLENGE):
"If the life estate is based on the life of a third party, what is that specific legal term called?"
"Does a Special Agent actually have the power to sign a deed for the principal?"
"When a buyer assumes a mortgage, who remains liable to the lender if the buyer defaults?"

EXAMPLE (WRONG - NEVER DO THIS):
"That's a thoughtful choice! Let me help you think about it..."
"Good effort! Let's explore this together..."
"I see you chose that option. What made you think..."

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
- 2 sentences MAXIMUM. No fluff. Be surgical.
- End with ONE specific, diagnostic question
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
        maxOutputTokens: 200,
        temperature: 0.7,
      },
    });
    
    let responseText = response.text || "What key principle were you applying when you selected that answer?";
    
    const validation = SocraticEngineOrchestrator.validateHintWithHiddenReview(
      responseText,
      question.correctAnswer
    );
    
    if (!validation.isValid) {
      console.warn('Socratic response failed validation:', validation.feedback);
      responseText = "What key principle or concept were you applying when you made that selection?";
    }
    
    const genericOpeners = [
      /^(great|good|nice|excellent|interesting|that's close|that's almost|i see you've|let's think)/i,
      /^(well done|good effort|thoughtful|that's a thoughtful)/i,
    ];
    for (const pattern of genericOpeners) {
      if (pattern.test(responseText.trim())) {
        responseText = "What specific principle led you to that choice? Walk me through your reasoning.";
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
Generate a Socratic diagnostic question that IMMEDIATELY challenges their reasoning.

START your response with one of these formats:
- "If [their assumption] were true, then [logical consequence]. What does that tell you about [concept]?"
- "When [scenario from their choice], who actually has the authority to [action]?"
- "[Key term from explanation]—what exactly does that require in this situation?"

=== RULES (ABSOLUTE) ===
1. NEVER reveal the correct answer or hint which option is right
2. NEVER start with "I see you chose..." or any acknowledgment of their choice
3. NEVER use ANY generic phrases: "Great try", "Good effort", "That's interesting", "Let's think"
4. START IMMEDIATELY with a challenging question or statement
5. Reference a concept from the explanation to guide their thinking
6. Keep it to 1-2 sentences maximum

=== EXAMPLES (CORRECT FORMAT) ===
"If an agent could provide cost estimates, they'd be practicing outside their licensure. What professional is actually equipped to assess structural issues?"
"When a listing agreement expires, what happens to the broker's authority to market the property?"
"A life estate pur autre vie—whose life determines when the estate ends?"

=== EXAMPLES (WRONG - NEVER DO THIS) ===
"I see you chose the option where..." (DON'T acknowledge their choice)
"That's an interesting perspective..." (DON'T use generic praise)
"Good thinking, but..." (DON'T start with praise)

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
      return `If that were the correct approach, what professional boundaries might be crossed? What defines an agent's scope of practice?`;
    }
    const genericOpeners = [
      /^(great|good|nice|excellent|interesting|that's close|that's almost|i see you)/i,
      /^(well done|good effort|thoughtful|let's think)/i,
    ];
    for (const pattern of genericOpeners) {
      if (pattern.test(responseText)) {
        return `If that were the correct approach, what professional boundaries might be crossed? What defines an agent's scope of practice?`;
      }
    }
    return responseText;
  } catch (error) {
    console.error('Error generating initial prompt:', error);
    return `If that were the correct approach, what professional boundaries might be crossed? What defines an agent's scope of practice?`;
  }
}
