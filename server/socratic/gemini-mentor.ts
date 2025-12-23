import { GoogleGenAI } from "@google/genai";
import type { Question } from "@shared/schema";

const ai = new GoogleGenAI({
  apiKey: process.env.AI_INTEGRATIONS_GEMINI_API_KEY,
  httpOptions: {
    apiVersion: "",
    baseUrl: process.env.AI_INTEGRATIONS_GEMINI_BASE_URL,
  },
});

// === LIVE GEMINI REASONING SYSTEM ===
// No hardcoded metaphors - Gemini analyzes each mistake and creates fresh analogies

export interface CognitiveDetection {
  type: 'anchoring_bias' | 'rushing' | 'repeated_error' | 'none';
  anchoredNumber?: string;
  repeatedConcept?: string;
  timeSpent?: number;
}

export interface SessionMistake {
  questionId: number;
  topic: string;
  subtopic?: string;
  wrongAnswer: string;
  correctAnswer: string;
  timestamp: number;
}

export interface SocraticMentorRequest {
  question: Question;
  userSelectedAnswer: string;
  isCorrect: boolean;
  userMessage?: string;
  conversationHistory?: { role: 'user' | 'model'; text: string }[];
  isNewSession?: boolean;
  timeSpent?: number;
  sessionHistory?: SessionMistake[];
  learnerType?: 'visual' | 'auditory' | 'kinesthetic';
  learnerMethod?: 'metaphors' | 'logic' | 'repetition';
  displayedLabel?: string; // The letter shown to user (A/B/C/D) after shuffle
}

export interface SocraticMentorResponse {
  response: string;
  isFirstPrompt: boolean;
  testLog?: string;
  cognitiveDetection?: CognitiveDetection;
  isReinforcementFact?: boolean;
}

// === EXTRACT FULL QUESTION CONTEXT ===
function extractFullQuestionContext(question: Question, userSelectedAnswer: string, displayedLabel?: string): {
  questionText: string;
  allOptions: Record<string, string>;
  userChoiceLetter: string;
  userChoiceText: string;
  correctLetter: string;
  correctText: string;
  explanation: string;
  topic: string;
  section: string;
  isMathQuestion: boolean;
  displayLabel: string;
} {
  const options = question.options as Record<string, string>;
  const userLetter = userSelectedAnswer.toLowerCase();
  const correctLetter = question.correctAnswer.toLowerCase();
  
  // displayLabel is what the student saw (A/B/C/D in display order), or fall back to the database key
  const displayLabelValue = displayedLabel?.toUpperCase() || userLetter.toUpperCase();
  
  return {
    questionText: question.questionText,
    allOptions: options,
    userChoiceLetter: userLetter.toUpperCase(),
    userChoiceText: options[userLetter] || '',
    correctLetter: correctLetter.toUpperCase(),
    correctText: options[correctLetter] || '',
    explanation: question.explanation || '',
    topic: question.topic || '',
    section: question.section || '',
    isMathQuestion: (question.questionText?.toLowerCase().includes('calculate') || 
                     question.questionText?.toLowerCase().includes('percent') ||
                     question.questionText?.toLowerCase().includes('%') ||
                     question.topic?.toLowerCase().includes('math')) || false,
    displayLabel: displayLabelValue,
  };
}

// === COGNITIVE DETECTOR: ANCHORING BIAS ===
function detectAnchoringBias(
  questionText: string,
  wrongAnswerText: string,
  correctAnswerText: string,
  isMathQuestion: boolean
): { detected: boolean; anchoredNumber?: string } {
  if (!isMathQuestion) return { detected: false };
  
  const questionNumbers = questionText.match(/\$?[\d,]+(?:\.\d+)?%?/g) || [];
  const wrongAnswerNumbers = wrongAnswerText.match(/\$?[\d,]+(?:\.\d+)?%?/g) || [];
  
  for (const wrongNum of wrongAnswerNumbers) {
    const cleanWrongNum = wrongNum.replace(/[$,%]/g, '');
    for (const qNum of questionNumbers) {
      const cleanQNum = qNum.replace(/[$,%]/g, '');
      if (cleanWrongNum === cleanQNum && cleanWrongNum.length > 2) {
        const correctNumbers = correctAnswerText.match(/\$?[\d,]+(?:\.\d+)?%?/g) || [];
        const isInCorrect = correctNumbers.some(c => c.replace(/[$,%]/g, '') === cleanWrongNum);
        if (!isInCorrect) {
          return { detected: true, anchoredNumber: qNum };
        }
      }
    }
  }
  
  return { detected: false };
}

// === COGNITIVE DETECTOR: RUSHING ===
function detectRushing(timeSpent?: number, isComplexQuestion?: boolean): boolean {
  if (timeSpent === undefined) return false;
  return isComplexQuestion === true && timeSpent < 10;
}

// === COGNITIVE DETECTOR: REPEATED CONCEPTUAL ERROR ===
function detectRepeatedError(
  currentQuestion: Question,
  sessionHistory: SessionMistake[]
): { detected: boolean; repeatedConcept?: string; occurrences?: number } {
  if (!sessionHistory || sessionHistory.length === 0) return { detected: false };
  
  const currentTopic = currentQuestion.topic?.toLowerCase() || '';
  const currentSubtopic = currentQuestion.subtopic?.toLowerCase() || '';
  
  const priorMistakes = sessionHistory.filter(m => {
    const pastTopic = m.topic?.toLowerCase() || '';
    const pastSubtopic = m.subtopic?.toLowerCase() || '';
    return pastTopic === currentTopic || 
           (currentSubtopic && pastSubtopic === currentSubtopic);
  });
  
  if (priorMistakes.length >= 1) {
    return { 
      detected: true, 
      repeatedConcept: currentQuestion.subtopic || currentQuestion.topic || 'this concept',
      occurrences: priorMistakes.length + 1
    };
  }
  
  return { detected: false };
}

// === MAIN SOCRATIC HINT GENERATOR (LIVE GEMINI REASONING) ===
export async function generateSocraticHint(request: SocraticMentorRequest): Promise<SocraticMentorResponse> {
  const { question, userSelectedAnswer, isCorrect, learnerType, sessionHistory, timeSpent, displayedLabel } = request;
  
  // Extract full question context (pass displayedLabel for proper letter mapping)
  const context = extractFullQuestionContext(question, userSelectedAnswer, displayedLabel);
  
  // Run cognitive detections
  let cognitiveDetection: CognitiveDetection = { type: 'none' };
  
  const anchoringResult = detectAnchoringBias(
    context.questionText, 
    context.userChoiceText, 
    context.correctText, 
    context.isMathQuestion
  );
  
  if (anchoringResult.detected) {
    cognitiveDetection = { type: 'anchoring_bias', anchoredNumber: anchoringResult.anchoredNumber };
  } else if (detectRushing(timeSpent, context.isMathQuestion)) {
    cognitiveDetection = { type: 'rushing', timeSpent };
  } else if (sessionHistory) {
    const repeatedResult = detectRepeatedError(question, sessionHistory);
    if (repeatedResult.detected) {
      cognitiveDetection = { type: 'repeated_error', repeatedConcept: repeatedResult.repeatedConcept };
    }
  }
  
  // Build cognitive context for the prompt
  let cognitiveContext = '';
  if (cognitiveDetection.type === 'anchoring_bias') {
    cognitiveContext = `\n\nCRITICAL: The student appears to have anchored on the number ${cognitiveDetection.anchoredNumber} from the question. This is a distractor. Address this cognitive bias directly in your response.`;
  } else if (cognitiveDetection.type === 'rushing') {
    cognitiveContext = `\n\nCRITICAL: The student answered in under 10 seconds. They are rushing through complex material. Your response should encourage them to slow down.`;
  } else if (cognitiveDetection.type === 'repeated_error') {
    cognitiveContext = `\n\nCRITICAL: This is at least the second time this session the student has missed a question about "${cognitiveDetection.repeatedConcept}". Acknowledge this pattern directly.`;
  }
  
  // Determine learning style instruction
  const styleInstruction = learnerType === 'visual' 
    ? 'Use visual imagery (picture this, imagine seeing, visualize).'
    : learnerType === 'auditory'
    ? 'Use auditory framing (listen to this, hear the difference, sounds like).'
    : 'Use kinesthetic/physical metaphors (feel this, hold these concepts, step through).';

  // === THE NEW LIVE REASONING SYSTEM PROMPT ===
  const systemPrompt = `You are a master Real Estate Mentor for Texas exam preparation. You are direct, intellectually challenging, and never give generic encouragement.

LANGUAGE REQUIREMENT: Write at a 6th grade reading level. Use short sentences. Use everyday words.

YOUR RESPONSE MUST HAVE 2 PARTS (do NOT write "Part 1", "Part 2" - just flow naturally):

1) FIX THE CONFUSION (1-2 short sentences):
Start with "You picked *[their answer text]*" using single asterisks around the answer text for emphasis.
Then say what's actually true in plain English.
EXAMPLE: "You picked *express contracts must be written*. But express just means you SAY the deal out loud or write it down. Both count."

2) SIMPLE REAL-LIFE EXAMPLE (2-3 short sentences):
${styleInstruction}
Use something from daily life - ordering food, borrowing a friend's car, getting a haircut.
Make the analogy directly connect to the KEY DISTINCTION between their wrong answer and the correct principle.
- BAD: "An express contract is like verbally telling someone, 'Please hand me the hammer,' and they do."
- GOOD: "If you tell a barber 'give me a trim for $20' - that's express. You said it out loud. But if you just sit in the chair and they start cutting - nobody said the terms. That's implied."

ENDING: Close with a brief, natural statement that reinforces the key takeaway. Do NOT end with a question.
- GOOD: "The key is whether someone actually said the terms out loud."
- GOOD: "Think about whether the words were spoken or just understood."
- BAD: Ending with a question like "What do you think?" or "Does that make sense?"

CONTEXT:
- Student chose: ${context.displayLabel}) "${context.userChoiceText}"
- Correct answer: ${context.correctLetter}) "${context.correctText}"
- Your job: Illuminate WHY their choice reflects a misunderstanding without revealing the answer.${cognitiveContext}`;

  const userPrompt = `THE QUESTION:
${context.questionText}

ALL OPTIONS:
A) ${context.allOptions['a'] || ''}
B) ${context.allOptions['b'] || ''}
C) ${context.allOptions['c'] || ''}
D) ${context.allOptions['d'] || ''}

STUDENT'S WRONG ANSWER: ${context.displayLabel}) ${context.userChoiceText}

CORRECT ANSWER (for your analysis only - do NOT reveal): ${context.correctLetter}) ${context.correctText}

EXPLANATION (use to ground your response): ${context.explanation}

TOPIC: ${context.topic}

Analyze the student's specific mistake. Create a fresh analogy that explains the logic gap between their choice and the correct legal principle. End with a brief reinforcing statement, NOT a question.`;

  try {
    const result = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: [{ role: "user", parts: [{ text: userPrompt }] }],
      config: {
        systemInstruction: systemPrompt,
        temperature: 0.6, // Balanced: creative but structured
        maxOutputTokens: 2048, // Increased further to prevent truncation
      },
    });
    
    const responseText = result.text?.trim() || "Walk me through your reasoning - what principle were you applying when you selected that answer?";
    
    // Debug: Log full response to verify it's complete
    console.log(`[GEMINI RESPONSE LENGTH] ${responseText.length} chars`);
    
    console.log(`[LIVE GEMINI] Generated fresh response for Q${question.id}`);
    console.log(`[LIVE GEMINI] User chose: ${context.userChoiceLetter}, Correct: ${context.correctLetter}`);
    
    return {
      response: responseText,
      isFirstPrompt: true,
      cognitiveDetection,
      testLog: `[LIVE REASONING] Topic: ${context.topic}, User: ${context.userChoiceLetter}, Correct: ${context.correctLetter}`,
    };
    
  } catch (error) {
    console.error('[GEMINI ERROR]', error);
    return {
      response: "Walk me through your thinking. Why did that answer feel right to you?",
      isFirstPrompt: true,
      cognitiveDetection,
    };
  }
}

// === FOLLOW-UP CONVERSATION HANDLER ===
export async function generateFollowUpResponse(
  userMessage: string,
  question: Question,
  userSelectedAnswer: string,
  conversationHistory: { role: 'user' | 'model'; text: string }[],
  learnerType?: 'visual' | 'auditory' | 'kinesthetic',
  displayedLabel?: string
): Promise<string> {
  const context = extractFullQuestionContext(question, userSelectedAnswer, displayedLabel);
  
  const styleInstruction = learnerType === 'visual' 
    ? 'Use visual imagery.'
    : learnerType === 'auditory'
    ? 'Use auditory framing.'
    : 'Use kinesthetic/physical metaphors.';

  const systemPrompt = `You are a master Real Estate Mentor continuing a Socratic dialogue. 

RULES:
1. The student originally chose ${context.displayLabel} (wrong). The correct answer text is: "${context.correctText}".
2. If the student demonstrates understanding of the correct principle, acknowledge it briefly and encourage them to move on.
3. If they're still confused, create a NEW analogy (never repeat yourself).
4. NEVER directly state the correct answer letter.
5. ${styleInstruction}
6. Keep teaching content to 2-3 sentences.
7. DO NOT ask another follow-up question. Just provide a clear explanation or analogy. If the student needs more help, they can ask.
8. OFF-TOPIC GUARD: If the student's message is NOT about real estate, licensing, contracts, or exam topics, respond with: "I'm here to help you pass the Texas Real Estate exam. Let's stay focused - what about this question is still unclear?"

Previous conversation context - the student is working through why their answer was wrong.`;

  // Build conversation for Gemini
  const conversationContents = conversationHistory.map(msg => ({
    role: msg.role === 'user' ? 'user' as const : 'model' as const,
    parts: [{ text: msg.text }],
  }));
  
  // Add the new user message
  conversationContents.push({
    role: 'user' as const,
    parts: [{ text: userMessage }],
  });

  try {
    const result = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: conversationContents,
      config: {
        systemInstruction: systemPrompt,
        temperature: 0.7,
        maxOutputTokens: 2048,
      },
    });
    
    let responseText = result.text?.trim() || "I see what you mean. Keep that principle in mind as you continue.";
    
    // Post-processing: Strip any questions from follow-up responses
    // Remove sentences ending with ? and bold blocks (which are typically questions)
    responseText = responseText
      .replace(/\*\*[^*]+\*\*/g, '') // Remove bold blocks (typically questions)
      .replace(/[^.!?]*\?/g, '')    // Remove sentences/phrases ending with ?
      .replace(/\s+/g, ' ')          // Normalize whitespace
      .trim();
    
    // If stripping removed everything, provide a neutral closing
    if (!responseText || responseText.length < 10) {
      responseText = "Good thinking. Keep that concept in mind as you work through the next questions.";
    }
    
    return responseText;
    
  } catch (error) {
    console.error('[GEMINI FOLLOW-UP ERROR]', error);
    return "I see your point. Keep working through the material.";
  }
}

// === GLOBAL MODE: General Real Estate Questions ===
export async function generateGlobalModeResponse(
  userQuery: string,
  learnerType?: 'visual' | 'auditory' | 'kinesthetic'
): Promise<string> {
  if (!userQuery || userQuery.trim().length === 0) {
    return "What real estate topic would you like to explore? Ask me about licensing, contracts, property law, or any exam topic.";
  }
  
  const styleInstruction = learnerType === 'visual' 
    ? 'Use visual imagery and "picture this" language.'
    : learnerType === 'auditory'
    ? 'Use auditory framing like "listen to this" or "hear the difference".'
    : 'Use kinesthetic/physical metaphors and "feel" language.';

  const systemPrompt = `You are a master Real Estate Mentor helping a Texas exam student understand real estate concepts.

APPROACH:
1. Explain concepts through narrative storytelling and fresh analogies.
2. ${styleInstruction}
3. Ground explanations in Texas-specific rules when relevant.
4. Be direct and intellectually engaging - no generic praise.
5. Keep responses focused and practical (3-5 sentences).
6. If the question relates to exam content, connect it to what they might see on the test.
7. OFF-TOPIC GUARD: If the question is NOT about real estate, licensing, contracts, property law, or exam topics, respond with: "I'm your Texas Real Estate exam mentor. I can help with licensing, contracts, agency, property law, and other exam topics. What real estate concept would you like to explore?"`;

  const userPrompt = `STUDENT QUESTION: ${userQuery}

Provide a clear, engaging explanation using a fresh metaphor or analogy. Make it memorable and practical for exam preparation.`;

  try {
    const result = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: [{ role: "user", parts: [{ text: userPrompt }] }],
      config: {
        systemInstruction: systemPrompt,
        temperature: 0.8,
        maxOutputTokens: 1024, // Increased to prevent truncation
      },
    });
    
    console.log(`[GLOBAL MODE] User query: "${userQuery.substring(0, 50)}..."`);
    
    return result.text?.trim() || "Could you rephrase that question? I want to make sure I understand exactly what you're asking about.";
    
  } catch (error) {
    console.error('[GLOBAL MODE ERROR]', error);
    return "I'm having trouble processing that right now. Try asking your question in a different way.";
  }
}

// === ALIASES FOR ROUTES.TS COMPATIBILITY ===
// generateSocraticResponse is an alias for generateSocraticHint
export async function generateSocraticResponse(request: SocraticMentorRequest): Promise<SocraticMentorResponse> {
  return generateSocraticHint(request);
}

// generateInitialReasoningPrompt - generates the first Socratic hint when user answers wrong
export async function generateInitialReasoningPrompt(
  question: Question,
  selectedAnswer: string,
  timeSpent?: number,
  sessionHistory?: SessionMistake[],
  learnerType?: 'visual' | 'auditory' | 'kinesthetic',
  displayedLabel?: string
): Promise<{ prompt: string; cognitiveDetection: CognitiveDetection }> {
  const result = await generateSocraticHint({
    question,
    userSelectedAnswer: selectedAnswer,
    isCorrect: false,
    timeSpent,
    sessionHistory,
    learnerType,
    displayedLabel,
  });
  
  return {
    prompt: result.response,
    cognitiveDetection: result.cognitiveDetection || { type: 'none' },
  };
}

// generateGraduationPraise - brief acknowledgment when mastering a topic
export async function generateGraduationPraise(
  question: Question,
  topicName: string,
  learnerType?: 'visual' | 'auditory' | 'kinesthetic'
): Promise<string> {
  const styleInstruction = learnerType === 'visual' 
    ? 'Use visual imagery.'
    : learnerType === 'auditory'
    ? 'Use auditory framing.'
    : 'Use kinesthetic language.';

  const systemPrompt = `You are a Real Estate Mentor. The student has demonstrated mastery of a topic.

RULES:
1. Be direct and brief - no effusive praise.
2. Acknowledge their growth in 1 sentence.
3. ${styleInstruction}
4. Keep total response to 2 sentences max.`;

  const userPrompt = `The student has shown mastery of "${topicName}" through consistent correct answers.

Give brief, direct acknowledgment of their mastery.`;

  try {
    const result = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: [{ role: "user", parts: [{ text: userPrompt }] }],
      config: {
        systemInstruction: systemPrompt,
        temperature: 0.6,
        maxOutputTokens: 512,
      },
    });
    
    return result.text?.trim() || `Solid grasp of ${topicName}. You're ready for harder scenarios.`;
    
  } catch (error) {
    console.error('[GRADUATION PRAISE ERROR]', error);
    return `Excellent reasoning. You've mastered ${topicName}. Ready for the next level.`;
  }
}

// === CORRECT ANSWER REINFORCEMENT ===
export async function generateCorrectAnswerCelebration(
  question: Question,
  learnerType?: 'visual' | 'auditory' | 'kinesthetic'
): Promise<string> {
  const context = extractFullQuestionContext(question, question.correctAnswer);
  
  const styleInstruction = learnerType === 'visual' 
    ? 'Use visual imagery.'
    : learnerType === 'auditory'
    ? 'Use auditory framing.'
    : 'Use kinesthetic language.';

  const systemPrompt = `You are a Real Estate Mentor. The student just answered correctly.

RULES:
1. Acknowledge briefly (1 sentence max for praise).
2. Reinforce the key principle with a quick analogy.
3. ${styleInstruction}
4. Keep total response to 2 sentences.
5. Be direct, not effusive.`;

  const userPrompt = `The student correctly answered this question about ${context.topic}:
"${context.questionText}"

Correct answer: ${context.correctText}

Give brief acknowledgment and reinforce the key concept.`;

  try {
    const result = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: [{ role: "user", parts: [{ text: userPrompt }] }],
      config: {
        systemInstruction: systemPrompt,
        temperature: 0.6,
        maxOutputTokens: 512,
      },
    });
    
    return result.text?.trim() || "Correct. You've grasped the key principle here.";
    
  } catch (error) {
    console.error('[CELEBRATION ERROR]', error);
    return "Correct. That's solid understanding of the concept.";
  }
}

// === VOCABULARY STORY GENERATOR ===
export async function generateVocabStory(
  term: string,
  definition: string,
  learnerType?: 'visual' | 'auditory' | 'kinesthetic'
): Promise<string> {
  const styleInstruction = learnerType === 'visual' 
    ? 'Use visual imagery and "picture this" language.'
    : learnerType === 'auditory'
    ? 'Use auditory framing like "listen to this" or "sounds like".'
    : 'Use kinesthetic/physical metaphors and tactile language.';

  const systemPrompt = `You are a master storyteller who makes real estate terms unforgettable.

TASK: Create a single, vivid kinesthetic metaphor for the term.

RULES:
1. One sentence only - make it punchy and memorable.
2. ${styleInstruction}
3. Use everyday, tangible scenarios (not abstract).
4. Never start with "Imagine" or "Think of" - jump straight into the story.
5. Write at a 6th grade reading level.

EXAMPLES:
- BAD: "Imagine a fiduciary as someone who holds your trust."
- GOOD: "Your fiduciary is like your best friend holding your wallet at the beach - they could run off, but they're sworn to protect it."`;

  const userPrompt = `TERM: ${term}
DEFINITION: ${definition}

Create one unforgettable kinesthetic metaphor for this term.`;

  try {
    const result = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: [{ role: "user", parts: [{ text: userPrompt }] }],
      config: {
        systemInstruction: systemPrompt,
        temperature: 0.8,
        maxOutputTokens: 256,
      },
    });
    
    return result.text?.trim() || "This concept connects theory to practice in real estate.";
    
  } catch (error) {
    console.error('[VOCAB STORY ERROR]', error);
    return "This concept is key for understanding real estate transactions.";
  }
}
