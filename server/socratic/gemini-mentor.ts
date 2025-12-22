import { GoogleGenAI } from "@google/genai";
import type { Question } from "@shared/schema";

const ai = new GoogleGenAI({
  apiKey: process.env.AI_INTEGRATIONS_GEMINI_API_KEY,
  httpOptions: {
    apiVersion: "",
    baseUrl: process.env.AI_INTEGRATIONS_GEMINI_BASE_URL,
  },
});

// === MODULAR CASCADE SYSTEM (3 LEGO BLOCKS) ===
// Block 1 (Fact): Uses the explanation field from the question JSON
// Block 2 (Analysis): Identifies the logical error between user's choice and correct answer
// Block 3 (Socratic Guardrail): Asks a leading question without giving away the answer

const MODULAR_SYSTEM_PROMPT = `You are a blunt, elite Real Estate Tutor. No greetings. No filler words. No generic praise.

Your response MUST follow this exact structure:

1. ANALYSIS (1 sentence): Identify the specific logical error in the student's thinking. What concept did they confuse with what?

2. SOCRATIC QUESTION (1 sentence): Ask a targeted question that guides them toward the correct principle WITHOUT revealing the answer.

STRICT RULES:
- Never say "Great try", "Interesting", "I see" or any encouragement
- Never reveal the correct answer directly
- Total response must be under 40 words
- Use complete sentences only`;

export interface SocraticMentorRequest {
  question: Question;
  userSelectedAnswer: string;
  isCorrect: boolean;
  userMessage?: string;
  conversationHistory?: { role: 'user' | 'model'; text: string }[];
  isNewSession?: boolean;
}

export interface SocraticMentorResponse {
  response: string;
  isFirstPrompt: boolean;
  testLog?: string;
}

// === EXTRACT EXPLICIT ANSWER TEXTS ===
function extractAnswerTexts(question: Question, userSelectedAnswer: string): {
  questionText: string;
  wrongAnswerText: string;
  correctAnswerText: string;
  wrongAnswerLetter: string;
  correctAnswerLetter: string;
  explanation: string;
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
    explanation: question.explanation || '',
  };
}

// === MODULAR CASCADE: Build the 3-Block Assembled Prompt ===
function buildModularCascadePrompt(
  questionText: string,
  wrongAnswerText: string,
  correctAnswerText: string,
  wrongAnswerLetter: string,
  explanation: string
): string {
  // Block 1 (Fact): The explanation from the question JSON - source of truth
  const block1 = `[BLOCK 1 - FACT]
AUTHORITATIVE EXPLANATION: ${explanation || "The correct answer follows a specific legal or professional standard that the student's choice violates."}`;

  // Block 2 (Analysis): Identify the SPECIFIC LOGICAL ERROR between wrong and correct
  const block2 = `[BLOCK 2 - LOGICAL ERROR ANALYSIS]
QUESTION: "${questionText}"
STUDENT CHOSE (${wrongAnswerLetter}): "${wrongAnswerText}"
CORRECT ANSWER: "${correctAnswerText}"
LOGICAL ERROR: The student confused "${wrongAnswerText.substring(0, 50)}..." with the correct concept. Identify what legal/professional principle distinguishes these two choices.`;

  // Block 3 (Socratic Guardrail): Instructions for the AI with strict word limit
  const block3 = `[BLOCK 3 - SOCRATIC GUARDRAIL]
YOUR TASK:
1. In ONE sentence, explain the specific logical error (what boundary/principle did they cross?)
2. In ONE sentence, ask a Socratic question that guides them to discover the correct principle.
STRICT LIMIT: Maximum 40 words total. Do NOT reveal the correct answer.`;

  return `${block1}

${block2}

${block3}`;
}

// === ENFORCE 40-WORD LIMIT ===
function enforceWordLimit(text: string, maxWords: number = 40): string {
  const words = text.split(/\s+/).filter(w => w.length > 0);
  if (words.length <= maxWords) return text;
  
  // Find the last sentence that fits within the limit
  const sentences = text.match(/[^.!?]+[.!?]+/g) || [text];
  let result = '';
  let wordCount = 0;
  
  for (const sentence of sentences) {
    const sentenceWords = sentence.split(/\s+/).filter(w => w.length > 0);
    if (wordCount + sentenceWords.length <= maxWords) {
      result += sentence;
      wordCount += sentenceWords.length;
    } else {
      break;
    }
  }
  
  // If we couldn't fit any complete sentence, just truncate
  if (!result.trim()) {
    result = words.slice(0, maxWords).join(' ') + '...';
  }
  
  return result.trim();
}

export async function generateSocraticResponse(request: SocraticMentorRequest): Promise<SocraticMentorResponse> {
  const { question, userSelectedAnswer, isCorrect, userMessage, conversationHistory, isNewSession } = request;
  
  // Session Memory Reset: If this is a new session, ignore conversation history
  const effectiveHistory = isNewSession ? [] : (conversationHistory || []);
  const isFirstPrompt = effectiveHistory.length === 0;
  
  // Extract explicit answer texts including explanation
  const { questionText, wrongAnswerText, correctAnswerText, wrongAnswerLetter, correctAnswerLetter, explanation } = 
    extractAnswerTexts(question, userSelectedAnswer);
  
  // === MODULAR CASCADE: Build 3 SEPARATE blocks ===
  // Block 1 (Fact): The authoritative explanation from the database
  const block1Fact = `AUTHORITATIVE FACT: ${explanation || "The correct answer follows a specific legal or professional standard."}`;
  
  // Block 2 (Logical Error Analysis): What the student confused
  const block2Analysis = `LOGICAL ERROR ANALYSIS:
Question: "${questionText}"
Student chose (${wrongAnswerLetter}): "${wrongAnswerText}"
Correct answer: "${correctAnswerText}"
The student confused this choice with the correct legal principle. What specific boundary distinguishes them?`;

  // Block 3 is embedded in the system instruction (MODULAR_SYSTEM_PROMPT)
  
  // Build messages array with SEPARATE parts for each block
  const messages: { role: 'user' | 'model'; parts: { text: string }[] }[] = [];
  
  // Add conversation history (if not a new session)
  for (const msg of effectiveHistory) {
    messages.push({
      role: msg.role,
      parts: [{ text: msg.text }],
    });
  }
  
  if (isFirstPrompt && !isCorrect) {
    // MODULAR CASCADE: Each block is a SEPARATE message in the contents array
    // Block 1 (Fact) - First user message
    messages.push({
      role: 'user',
      parts: [{ text: `[BLOCK 1 - FACT]\n${block1Fact}` }],
    });
    // Model acknowledgment (required for multi-turn)
    messages.push({
      role: 'model',
      parts: [{ text: 'I understand the authoritative fact. Proceeding to analysis.' }],
    });
    // Block 2 (Analysis) - Second user message
    messages.push({
      role: 'user',
      parts: [{ text: `[BLOCK 2 - ANALYSIS]\n${block2Analysis}` }],
    });
    // Model acknowledgment
    messages.push({
      role: 'model',
      parts: [{ text: 'I see the logical error. Ready for task.' }],
    });
    // Block 3 (Task) - Third user message (guardrail is also in system instruction)
    messages.push({
      role: 'user',
      parts: [{ text: `[BLOCK 3 - TASK]\nUsing the FACT and ANALYSIS above, identify the logical error in ONE sentence. Then ask ONE Socratic question. Maximum 40 words total.` }],
    });
  } else if (userMessage) {
    // Follow-up conversation - simpler structure
    messages.push({
      role: 'user',
      parts: [{ text: `[CONTEXT]\n${block1Fact}` }],
    });
    messages.push({
      role: 'model',
      parts: [{ text: 'Context received.' }],
    });
    messages.push({
      role: 'user',
      parts: [{ text: `[STUDENT'S FOLLOW-UP]\n${userMessage}\n\n[TASK] Respond using the context. Maximum 40 words.` }],
    });
  } else {
    // Default cascade structure
    messages.push({
      role: 'user',
      parts: [{ text: `[BLOCK 1 - FACT]\n${block1Fact}` }],
    });
    messages.push({
      role: 'model',
      parts: [{ text: 'Fact received.' }],
    });
    messages.push({
      role: 'user',
      parts: [{ text: `[BLOCK 2 - ANALYSIS]\n${block2Analysis}\n\n[TASK] Identify the logical error and ask ONE Socratic question. Maximum 40 words.` }],
    });
  }
  
  // === ASSEMBLED PROMPT LOG (Modular Cascade) ===
  const testLog = `
╔═══════════════════════════════════════════════════════════════╗
║           MODULAR CASCADE - ASSEMBLED PROMPT                  ║
╠═══════════════════════════════════════════════════════════════╣
║ Timestamp: ${new Date().toISOString()}
║ Is New Session: ${isNewSession || false}
║ Is First Prompt: ${isFirstPrompt}
║ History Length: ${effectiveHistory.length}
╠═══════════════════════════════════════════════════════════════╣
║ BLOCK 1 (FACT):
${block1Fact}
╠═══════════════════════════════════════════════════════════════╣
║ BLOCK 2 (ANALYSIS):
${block2Analysis}
╠═══════════════════════════════════════════════════════════════╣
║ BLOCK 3 (SOCRATIC GUARDRAIL):
${MODULAR_SYSTEM_PROMPT}
╚═══════════════════════════════════════════════════════════════╝
`;
  
  // Log the assembled prompt to console
  console.log(testLog);
  
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: messages,
      config: {
        systemInstruction: MODULAR_SYSTEM_PROMPT,
        maxOutputTokens: 80, // Enforce 40-word limit
        temperature: 0.4, // More deterministic
      },
    });
    
    // Build a specific fallback using the actual wrong answer text
    const specificFallback = wrongAnswerText 
      ? `Choosing "${wrongAnswerText}" suggests confusion about legal boundaries. What distinguishes this from the correct professional standard?`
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
    
    // Enforce 40-word limit
    responseText = enforceWordLimit(responseText, 40);
    
    return {
      response: responseText,
      isFirstPrompt,
      testLog,
    };
  } catch (error) {
    console.error('Error generating Socratic response:', error);
    throw error;
  }
}

export async function generateInitialReasoningPrompt(question: Question, userSelectedAnswer: string): Promise<string> {
  const { questionText, wrongAnswerText, correctAnswerText, wrongAnswerLetter, correctAnswerLetter, explanation } = 
    extractAnswerTexts(question, userSelectedAnswer);
  
  // === MODULAR CASCADE: Build 3 SEPARATE blocks ===
  const block1Fact = `AUTHORITATIVE FACT: ${explanation || "The correct answer follows a specific legal or professional standard."}`;
  const block2Analysis = `LOGICAL ERROR ANALYSIS:
Question: "${questionText}"
Student chose (${wrongAnswerLetter}): "${wrongAnswerText}"
Correct answer: "${correctAnswerText}"
The student confused this choice with the correct legal principle.`;

  // Build multi-turn messages for modular cascade
  const messages: { role: 'user' | 'model'; parts: { text: string }[] }[] = [
    { role: 'user', parts: [{ text: `[BLOCK 1 - FACT]\n${block1Fact}` }] },
    { role: 'model', parts: [{ text: 'Fact received.' }] },
    { role: 'user', parts: [{ text: `[BLOCK 2 - ANALYSIS]\n${block2Analysis}\n\n[TASK] Identify the logical error and ask ONE Socratic question. Maximum 40 words.` }] },
  ];
  
  // === ASSEMBLED PROMPT LOG ===
  const testLog = `
╔═══════════════════════════════════════════════════════════════╗
║      INITIAL PROMPT - MODULAR CASCADE                         ║
╠═══════════════════════════════════════════════════════════════╣
║ Timestamp: ${new Date().toISOString()}
║ Question: "${questionText.substring(0, 50)}..."
║ Wrong (${wrongAnswerLetter}): "${wrongAnswerText.substring(0, 40)}..."
║ Correct: "${correctAnswerText.substring(0, 40)}..."
╠═══════════════════════════════════════════════════════════════╣
║ BLOCK 1 (FACT): ${block1Fact.substring(0, 100)}...
║ BLOCK 2 (ANALYSIS): ${block2Analysis.substring(0, 100)}...
╚═══════════════════════════════════════════════════════════════╝
`;
  console.log(testLog);

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: messages,
      config: {
        systemInstruction: MODULAR_SYSTEM_PROMPT,
        maxOutputTokens: 80,
        temperature: 0.4,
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
    
    // Enforce 40-word limit
    responseText = enforceWordLimit(responseText, 40);
    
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
