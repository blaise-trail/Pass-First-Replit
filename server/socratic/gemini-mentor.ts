import { GoogleGenAI } from "@google/genai";
import type { Question } from "@shared/schema";

const ai = new GoogleGenAI({
  apiKey: process.env.AI_INTEGRATIONS_GEMINI_API_KEY,
  httpOptions: {
    apiVersion: "",
    baseUrl: process.env.AI_INTEGRATIONS_GEMINI_BASE_URL,
  },
});

// === HARD-CODED SYSTEM PROMPT (COLD + INSTRUCTIONAL DEPTH) ===
const BLUNT_TUTOR_SYSTEM_PROMPT = `You are a blunt, elite Real Estate Tutor. Do not greet the student. Do not use filler words.

INSTRUCTION: In 1-2 complete sentences, explain the specific legal or professional boundary crossed by the user's choice. Do not just name the concept; explain the consequence (e.g., "Giving a specific repair estimate creates a liability that exceeds a licensee's expertise").

SOCRATIC QUESTION: Follow up with one question that forces the student to identify the correct professional standard.

FORMAT: Never use fragments. Always provide a complete logical thought.

CONSTRAINT: Keep the total response between 30 and 50 words. Do not exceed 50 words, but do not drop below 25.`;

export interface SocraticMentorRequest {
  question: Question;
  userSelectedAnswer: string;
  isCorrect: boolean;
  userMessage?: string;
  conversationHistory?: { role: 'user' | 'model'; text: string }[];
  isNewSession?: boolean; // Flag to clear history for new challenge sessions
}

export interface SocraticMentorResponse {
  response: string;
  isFirstPrompt: boolean;
  testLog?: string; // Debug log showing what was sent to Gemini
}

// === EXTRACT EXPLICIT ANSWER TEXTS ===
function extractAnswerTexts(question: Question, userSelectedAnswer: string): {
  questionText: string;
  wrongAnswerText: string;
  correctAnswerText: string;
  wrongAnswerLetter: string;
  correctAnswerLetter: string;
} {
  const options = question.options as Record<string, string>;
  const wrongAnswerLetter = userSelectedAnswer.toLowerCase();
  const correctAnswerLetter = question.correctAnswer.toLowerCase();
  
  return {
    questionText: question.questionText,
    wrongAnswerText: options[wrongAnswerLetter] || '',
    correctAnswerText: options[correctAnswerLetter] || '',
    wrongAnswerLetter: wrongAnswerLetter.toUpperCase(),
    correctAnswerLetter: correctAnswerLetter.toUpperCase(),
  };
}

// === BUILD USER MESSAGE WITH EXPLICIT DATA ===
function buildExplicitUserMessage(
  questionText: string,
  wrongAnswerText: string,
  correctAnswerText: string,
  wrongAnswerLetter: string
): string {
  // Fallback when wrong answer text is missing (per spec: exact placeholder format)
  if (!wrongAnswerText || wrongAnswerText.trim() === '') {
    return `The student answered incorrectly on this question:
QUESTION: "${questionText}"
Explain the difference between [${correctAnswerText}] and [Wrong Concept].`;
  }

  return `QUESTION: "${questionText}"

STUDENT'S WRONG ANSWER (${wrongAnswerLetter}): "${wrongAnswerText}"

CORRECT ANSWER: "${correctAnswerText}"

The student chose the wrong answer. Follow your instructions exactly.`;
}

export async function generateSocraticResponse(request: SocraticMentorRequest): Promise<SocraticMentorResponse> {
  const { question, userSelectedAnswer, isCorrect, userMessage, conversationHistory, isNewSession } = request;
  
  // Session Memory Reset: If this is a new session, ignore conversation history
  const effectiveHistory = isNewSession ? [] : (conversationHistory || []);
  const isFirstPrompt = effectiveHistory.length === 0;
  
  // Extract explicit answer texts
  const { questionText, wrongAnswerText, correctAnswerText, wrongAnswerLetter, correctAnswerLetter } = 
    extractAnswerTexts(question, userSelectedAnswer);
  
  // Build the user message with explicit data
  let currentMessage: string;
  
  if (isFirstPrompt && !isCorrect) {
    currentMessage = buildExplicitUserMessage(questionText, wrongAnswerText, correctAnswerText, wrongAnswerLetter);
  } else if (userMessage) {
    // Follow-up conversation - include context
    currentMessage = `CONTEXT - Question: "${questionText}"
Student's wrong answer was: "${wrongAnswerText}"
Correct answer is: "${correctAnswerText}"

STUDENT'S FOLLOW-UP: ${userMessage}`;
  } else {
    currentMessage = `CONTEXT - Question: "${questionText}"
Student's wrong answer was: "${wrongAnswerText}"
Correct answer is: "${correctAnswerText}"

Help the student understand their mistake.`;
  }
  
  // Build messages array
  const messages: { role: 'user' | 'model'; parts: { text: string }[] }[] = [];
  
  // Add conversation history (if not a new session)
  for (const msg of effectiveHistory) {
    messages.push({
      role: msg.role,
      parts: [{ text: msg.text }],
    });
  }
  
  // Add current message
  messages.push({
    role: 'user',
    parts: [{ text: currentMessage }],
  });
  
  // === TEST LOG - EXACT PAYLOAD SENT TO GEMINI ===
  const testLog = `
=== GEMINI MENTOR TEST LOG ===
Timestamp: ${new Date().toISOString()}
Is New Session: ${isNewSession || false}
Is First Prompt: ${isFirstPrompt}
Conversation History Length: ${effectiveHistory.length}

--- SYSTEM PROMPT (HARD-CODED) ---
${BLUNT_TUTOR_SYSTEM_PROMPT}

--- USER MESSAGE SENT ---
${currentMessage}

--- EXTRACTED DATA ---
Question Text: "${questionText}"
Wrong Answer (${wrongAnswerLetter}): "${wrongAnswerText}"
Correct Answer (${correctAnswerLetter}): "${correctAnswerText}"
=== END TEST LOG ===
`;
  
  // Log to server console for verification
  console.log(testLog);
  
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: messages,
      config: {
        systemInstruction: BLUNT_TUTOR_SYSTEM_PROMPT,
        maxOutputTokens: 100, // Keep responses short
        temperature: 0.5, // More deterministic
      },
    });
    
    // Build a specific fallback using the actual wrong answer text
    const specificFallback = wrongAnswerText 
      ? `Choosing "${wrongAnswerText}" crosses a professional boundary. What is the correct standard here?`
      : "Your choice reflects a misunderstanding. What specific legal requirement applies here?";
    
    let responseText = response.text || specificFallback;
    
    // Post-processing: Remove any greetings or filler that slipped through
    const bannedPatterns = [
      /^(hi|hello|hey|greetings|welcome)[,!.\s]*/i,
      /^(great|good|nice|excellent|interesting|that's close|i see|i understand)[,!.\s]*/i,
      /^(well done|good effort|thoughtful|let me help)[,!.\s]*/i,
    ];
    
    for (const pattern of bannedPatterns) {
      if (pattern.test(responseText.trim())) {
        responseText = responseText.replace(pattern, '').trim();
      }
    }
    
    // Ensure response starts with a capital letter after cleanup
    if (responseText.length > 0) {
      responseText = responseText.charAt(0).toUpperCase() + responseText.slice(1);
    }
    
    return {
      response: responseText,
      isFirstPrompt,
      testLog, // Include test log for debugging
    };
  } catch (error) {
    console.error('Error generating Socratic response:', error);
    throw error;
  }
}

export async function generateInitialReasoningPrompt(question: Question, userSelectedAnswer: string): Promise<string> {
  const { questionText, wrongAnswerText, correctAnswerText, wrongAnswerLetter, correctAnswerLetter } = 
    extractAnswerTexts(question, userSelectedAnswer);
  
  // Fallback when wrong answer text is missing (per spec: exact bracketed format)
  const userMessage = wrongAnswerText 
    ? buildExplicitUserMessage(questionText, wrongAnswerText, correctAnswerText, wrongAnswerLetter)
    : `The student answered incorrectly. QUESTION: "${questionText}" Explain the difference between [${correctAnswerText}] and [Wrong Concept].`;
  
  // === TEST LOG ===
  const testLog = `
=== INITIAL PROMPT TEST LOG ===
Timestamp: ${new Date().toISOString()}
Question Text: "${questionText}"
Wrong Answer (${wrongAnswerLetter}): "${wrongAnswerText}"
Correct Answer (${correctAnswerLetter}): "${correctAnswerText}"
System Prompt: ${BLUNT_TUTOR_SYSTEM_PROMPT}
User Message: ${userMessage}
=== END TEST LOG ===
`;
  console.log(testLog);

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: [{ role: 'user', parts: [{ text: userMessage }] }],
      config: {
        systemInstruction: BLUNT_TUTOR_SYSTEM_PROMPT,
        maxOutputTokens: 100,
        temperature: 0.5,
      },
    });
    
    let responseText = response.text?.trim();
    if (!responseText || responseText.length < 20) {
      return `Your selection reflects a misunderstanding of this concept. What specific legal requirement distinguishes this from similar terms?`;
    }
    
    // Remove banned openers
    const bannedPatterns = [
      /^(hi|hello|hey|greetings|welcome)[,!.\s]*/i,
      /^(great|good|nice|excellent|interesting|that's close|i see|i understand)[,!.\s]*/i,
    ];
    for (const pattern of bannedPatterns) {
      if (pattern.test(responseText)) {
        responseText = responseText.replace(pattern, '').trim();
      }
    }
    
    if (responseText.length > 0) {
      responseText = responseText.charAt(0).toUpperCase() + responseText.slice(1);
    }
    
    return responseText;
  } catch (error) {
    console.error('Error generating initial prompt:', error);
    return `Your answer involves a specific legal principle. What requirement must be met for that principle to apply?`;
  }
}

export async function generateGraduationPraise(question: Question, topicName: string): Promise<string> {
  const userPrompt = `The student answered correctly about "${topicName}". Write a 1-sentence acknowledgment of their mastery. No greetings. No generic praise like "Great job!" Be specific about the topic. Under 20 words.`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
      config: {
        maxOutputTokens: 50,
        temperature: 0.5,
      },
    });
    
    const responseText = response.text?.trim();
    if (!responseText || responseText.length < 10) {
      return `Solid understanding of ${topicName}. You're ready for the next level.`;
    }
    return responseText;
  } catch (error) {
    console.error('Error generating graduation praise:', error);
    return `Solid understanding of ${topicName}. You're ready for the next level.`;
  }
}
