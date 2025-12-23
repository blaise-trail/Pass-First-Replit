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

const MODULAR_SYSTEM_PROMPT = `You are an elite, blunt Real Estate Tutor. Respond in EXACTLY two sentences.

Sentence 1: Contrast the user's wrong choice text against the correct legal fact.
Sentence 2: Ask one direct question.

No fluff. No "I understand." No "Keep practicing." No "That's interesting."
Under 40 words total.`;

// === COGNITIVE LAYER TYPES ===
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
  timeSpent?: number; // Time in seconds to answer the question
  sessionHistory?: SessionMistake[]; // Last 3 mistakes in session
  learnerType?: 'visual' | 'auditory' | 'kinesthetic'; // From Discovery Quiz
  learnerMethod?: 'metaphors' | 'logic' | 'repetition'; // From Discovery Quiz
}

export interface SocraticMentorResponse {
  response: string;
  isFirstPrompt: boolean;
  testLog?: string;
  cognitiveDetection?: CognitiveDetection; // For UI amber border
  isReinforcementFact?: boolean; // For correct answer celebrations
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

// === COGNITIVE DETECTOR: ANCHORING BIAS ===
function detectAnchoringBias(
  questionText: string,
  wrongAnswerText: string,
  correctAnswerText: string,
  isMathQuestion: boolean
): { detected: boolean; anchoredNumber?: string } {
  if (!isMathQuestion) return { detected: false };
  
  // Extract numbers from the question text
  const questionNumbers = questionText.match(/\$?[\d,]+(?:\.\d+)?%?/g) || [];
  
  // Extract numbers from the wrong answer
  const wrongAnswerNumbers = wrongAnswerText.match(/\$?[\d,]+(?:\.\d+)?%?/g) || [];
  
  // Check if wrong answer contains a number that appears in the question
  for (const wrongNum of wrongAnswerNumbers) {
    const cleanWrongNum = wrongNum.replace(/[$,%]/g, '');
    for (const qNum of questionNumbers) {
      const cleanQNum = qNum.replace(/[$,%]/g, '');
      if (cleanWrongNum === cleanQNum && cleanWrongNum.length > 2) {
        // Verify this number is NOT in the correct answer (meaning it's a distractor)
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
  // If complex question answered in under 10 seconds, they're rushing
  return isComplexQuestion === true && timeSpent < 10;
}

// === COGNITIVE DETECTOR: REPEATED CONCEPTUAL ERROR ===
function detectRepeatedError(
  currentQuestion: Question,
  sessionHistory: SessionMistake[]
): { detected: boolean; repeatedConcept?: string; occurrences?: number } {
  if (!sessionHistory || sessionHistory.length === 0) return { detected: false };
  
  // Check if they've missed the same topic/subtopic before in this session
  const currentTopic = currentQuestion.topic?.toLowerCase() || '';
  const currentSubtopic = currentQuestion.subtopic?.toLowerCase() || '';
  
  const priorMistakes = sessionHistory.filter(m => {
    const pastTopic = m.topic?.toLowerCase() || '';
    const pastSubtopic = m.subtopic?.toLowerCase() || '';
    // Same topic OR same subtopic = conceptual pattern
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

// === BUILD COGNITIVE-AWARE PROMPT ===
function buildCognitivePrompt(
  detection: CognitiveDetection,
  wrongAnswerText: string,
  correctAnswerText: string,
  explanation: string
): string {
  let cognitivePrefix = '';
  
  if (detection.type === 'anchoring_bias' && detection.anchoredNumber) {
    cognitivePrefix = `CRITICAL OBSERVATION: The student anchored to ${detection.anchoredNumber} from the question prompt. This number is a distractor, not the calculated result. Your Sentence 1 MUST start with: "I notice you're anchoring to the ${detection.anchoredNumber} mentioned in the prompt. Does that figure represent the sales price or the calculated amount?"`;
  } else if (detection.type === 'rushing') {
    cognitivePrefix = `CRITICAL OBSERVATION: The student answered in under 10 seconds. They are rushing. Your Sentence 1 MUST start with: "Slow down. You're moving too fast through complex clauses. Re-read the difference between..."`;
  } else if (detection.type === 'repeated_error' && detection.repeatedConcept) {
    cognitivePrefix = `CRITICAL OBSERVATION: This is at least the second time the student has missed a ${detection.repeatedConcept} question this session. Your Sentence 1 MUST start with: "This is the second time this concept has tripped you up. Focus purely on..."`;
  }
  
  return cognitivePrefix;
}

// === TEACHING METAPHORS LIBRARY ===
// Visual, Auditory and Kinesthetic metaphors for complex concepts
const TEACHING_METAPHORS: Record<string, { metaphor: string; type: 'visual' | 'auditory' | 'kinesthetic' }[]> = {
  'ltv': [
    { metaphor: 'Picture LTV as a thermometer - the higher it rises (more borrowed vs. value), the more risk "heat" the lender feels.', type: 'visual' },
    { metaphor: 'Think of LTV as a bass drum in a song - it sets the rhythm for the entire loan. The deeper the beat (higher LTV), the riskier the tune.', type: 'auditory' },
    { metaphor: 'Imagine holding two stacks of bills - one is your equity, one is the loan. LTV measures how heavy the loan stack is compared to the total.', type: 'kinesthetic' },
  ],
  'loan-to-value': [
    { metaphor: 'Picture LTV as a thermometer - the higher it rises (more borrowed vs. value), the more risk "heat" the lender feels.', type: 'visual' },
    { metaphor: 'Think of LTV as a bass drum in a song - it sets the rhythm for the entire loan. The deeper the beat (higher LTV), the riskier the tune.', type: 'auditory' },
    { metaphor: 'Imagine holding two stacks of bills - one is your equity, one is the loan. LTV measures how heavy the loan stack is compared to the total.', type: 'kinesthetic' },
  ],
  'fiduciary': [
    { metaphor: 'Visualize a mirror - every action you take reflects directly onto your client. Your loyalty, disclosure, confidentiality - all visible in that reflection.', type: 'visual' },
    { metaphor: 'A fiduciary duty is like an echo - every action you take bounces back to your client. You hear it coming back: loyalty, disclosure, confidentiality.', type: 'auditory' },
    { metaphor: 'Think of fiduciary duty as wearing your client\'s shoes - you feel every step they take, making their interests your own.', type: 'kinesthetic' },
  ],
  'agency': [
    { metaphor: 'Visualize a mirror - every action you take reflects directly onto your client. Your loyalty, disclosure, confidentiality - all visible in that reflection.', type: 'visual' },
    { metaphor: 'A fiduciary duty is like an echo - every action you take bounces back to your client. You hear it coming back: loyalty, disclosure, confidentiality.', type: 'auditory' },
    { metaphor: 'Think of agency as wearing your client\'s shoes - you feel every step they take, making their interests your own.', type: 'kinesthetic' },
  ],
  'bundle of rights': [
    { metaphor: 'Picture property rights as five colored ribbons tied together. Each color represents: possession, control, enjoyment, exclusion, disposition. Cut one, bundle looks different.', type: 'visual' },
    { metaphor: 'Property rights sound like a chord - five notes together: possession, control, enjoyment, exclusion, disposition. Remove one note, the harmony changes.', type: 'auditory' },
    { metaphor: 'Property rights are a bundle of sticks. Each stick represents a right: possession, control, enjoyment, exclusion, disposition. Remove one, and the bundle gets smaller.', type: 'kinesthetic' },
  ],
  'property rights': [
    { metaphor: 'Picture property rights as five colored ribbons tied together. Each color represents: possession, control, enjoyment, exclusion, disposition. Cut one, bundle looks different.', type: 'visual' },
    { metaphor: 'Property rights sound like a chord - five notes together: possession, control, enjoyment, exclusion, disposition. Remove one note, the harmony changes.', type: 'auditory' },
    { metaphor: 'Property rights are a bundle of sticks. Each stick represents a right: possession, control, enjoyment, exclusion, disposition. Remove one, and the bundle gets smaller.', type: 'kinesthetic' },
  ],
  'encroachment': [
    { metaphor: 'Draw a line between two properties - an encroachment is when something from one side crosses that line onto the other side.', type: 'visual' },
    { metaphor: 'An encroachment sounds like someone knocking on your door but never leaving - a persistent intrusion across your boundary.', type: 'auditory' },
    { metaphor: 'An encroachment is like your neighbor building their fence onto your sidewalk. Your sidewalk, their fence - that is a physical intrusion onto your property.', type: 'kinesthetic' },
  ],
  'encroachments': [
    { metaphor: 'Draw a line between two properties - an encroachment is when something from one side crosses that line onto the other side.', type: 'visual' },
    { metaphor: 'An encroachment sounds like someone knocking on your door but never leaving - a persistent intrusion across your boundary.', type: 'auditory' },
    { metaphor: 'An encroachment is like your neighbor building their fence onto your sidewalk. Your sidewalk, their fence - that is a physical intrusion onto your property.', type: 'kinesthetic' },
  ],
  'commission': [
    { metaphor: 'Picture a pie chart - the commission is a slice that gets divided between listing agent, buyer agent, and brokers.', type: 'visual' },
    { metaphor: 'Commission splits sound like a conversation - "You get this, I get that" - each party hears their share announced.', type: 'auditory' },
    { metaphor: 'Commission is like cutting a cake - you slice it based on agreed percentages, then each party takes their piece.', type: 'kinesthetic' },
  ],
  'earnest money': [
    { metaphor: 'Visualize earnest money as a colored flag planted in the ground - it shows serious intent, visible to all parties.', type: 'visual' },
    { metaphor: 'Earnest money is like a handshake that echoes - it reverberates through the deal, saying "I am serious about this purchase."', type: 'auditory' },
    { metaphor: 'Earnest money is like putting your hand on the table - a physical commitment that shows you are in the game.', type: 'kinesthetic' },
  ],
  'flood': [
    { metaphor: 'The Map vs The Fortune: agents show historical flood data (The Map). Guaranteeing future flood status (The Fortune) is outside your license.', type: 'visual' },
    { metaphor: 'The Map vs The Fortune: your license lets you read FEMA records (The Map). Future flood guarantees (The Fortune) are fortune-telling.', type: 'auditory' },
    { metaphor: 'The Map vs The Fortune: agents provide historical data (The Map). Future guarantees (The Fortune) cross the line from disclosure to prediction.', type: 'kinesthetic' },
  ],
  'flood zone': [
    { metaphor: 'The Map vs The Fortune: agents show historical flood data (The Map). Guaranteeing future flood status (The Fortune) is outside your license.', type: 'visual' },
    { metaphor: 'The Map vs The Fortune: your license lets you read FEMA records (The Map). Future flood guarantees (The Fortune) are fortune-telling.', type: 'auditory' },
    { metaphor: 'The Map vs The Fortune: agents provide historical data (The Map). Future guarantees (The Fortune) cross the line from disclosure to prediction.', type: 'kinesthetic' },
  ],
  'surveyor': [
    { metaphor: 'A surveyor\'s report is like a photograph with measurements - precise boundaries frozen in time.', type: 'visual' },
    { metaphor: 'A surveyor speaks with authority - their measurements are the final word on where your property begins and ends.', type: 'auditory' },
    { metaphor: 'Think of it like Pilot vs. Air Traffic Controller: the agent can SEE the weather (flood map), but only the Controller (Surveyor/FEMA) can clear the plane for landing (certify the boundaries). The agent observes and discloses; the surveyor certifies.', type: 'kinesthetic' },
  ],
  'disclosure': [
    { metaphor: 'Disclosure is like turning on all the lights in a house - everything becomes visible, nothing hidden.', type: 'visual' },
    { metaphor: 'Disclosure sounds like reading the full terms aloud - every material fact spoken clearly.', type: 'auditory' },
    { metaphor: 'Disclosure is like handing over the keys and the manual - everything the buyer needs to know, placed in their hands.', type: 'kinesthetic' },
  ],
};

// === SECTION-BASED METAPHORS ===
// These metaphors are mapped by National Exam Section ID for accurate context matching
const SECTION_METAPHORS: Record<string, { metaphor: string; type: 'visual' | 'auditory' | 'kinesthetic' }[]> = {
  // Section I: Property Characteristics → Bundle of Sticks (property rights)
  'I': [
    { metaphor: 'Picture property rights as five colored ribbons tied together - possession, control, enjoyment, exclusion, disposition. Each ribbon is a distinct right.', type: 'visual' },
    { metaphor: 'Property rights sound like a chord - five notes together: possession, control, enjoyment, exclusion, disposition. Remove one note, the harmony changes.', type: 'auditory' },
    { metaphor: 'Property rights are a bundle of sticks. Each stick is a right: possession, control, enjoyment, exclusion, disposition. Remove one, the bundle shrinks.', type: 'kinesthetic' },
  ],
  // Section IV: Agency → The Echo (fiduciary feedback loop)
  'IV': [
    { metaphor: 'Think of agency like a GPS: it shows you the legal path to follow. Predicting where the market goes is fortune-telling, not navigation.', type: 'visual' },
    { metaphor: 'Agency is like an echo - every action you take bounces back to your client. Loyalty, disclosure, confidentiality - you hear each duty returned.', type: 'auditory' },
    { metaphor: 'Agency is like wearing your client\'s shoes - you feel every step they take. Your fiduciary duty means their interests become your footsteps.', type: 'kinesthetic' },
  ],
  // Section V: Contracts → GPS vs Fortune Teller (ALL variants must use narrative format)
  'V': [
    { metaphor: 'Think of this situation like a GPS vs. a Fortune Teller. A GPS shows you where roads actually exist right now. A Fortune Teller claims to see roads that might appear in the future. Your license is a GPS - it lets you show buyers what the property records and disclosures reveal today.', type: 'visual' },
    { metaphor: 'Think of this situation like a GPS vs. a Fortune Teller. A GPS speaks facts: turn left here, the road is paved. A Fortune Teller whispers predictions about where the road might go next year. Your license gives you the GPS voice, not the crystal ball.', type: 'auditory' },
    { metaphor: 'Think of this situation like a GPS vs. a Fortune Teller. Imagine holding two tools: a GPS in one hand showing real roads, and a crystal ball in the other claiming to predict traffic five years from now. Your license puts the GPS in your hand - you can show buyers the existing map of comparable sales, disclosures, and property records. The moment you start predicting what a property will be worth in the future, you have dropped the GPS and picked up the crystal ball.', type: 'kinesthetic' },
  ],
  // Section VII: Math → The Safety Net (error-catching)
  'VII': [
    { metaphor: 'Math problems have a safety net: check your units (dollars, percentages, years) at each step. If units don\'t match, you\'ve made an error.', type: 'visual' },
    { metaphor: 'Listen for the numbers that echo back: if the question says 6% annually, your answer should reflect 6% - not 60% or 0.6%.', type: 'auditory' },
    { metaphor: 'The Safety Net: before selecting, physically trace through each calculation step. If a number from the question appears unchanged in your answer, you may have skipped a step.', type: 'kinesthetic' },
  ],
};

// === STRICT METAPHOR DEFINITIONS ===
// Each metaphor is hardcoded to prevent any possibility of mismatch
const METAPHOR_BUNDLE_OF_STICKS = {
  visual: 'Picture property rights as five colored ribbons tied together - possession, control, enjoyment, exclusion, disposition. Each ribbon is a distinct right.',
  auditory: 'Property rights sound like a chord - five notes together: possession, control, enjoyment, exclusion, disposition. Remove one note, the harmony changes.',
  kinesthetic: 'Property rights are a bundle of sticks. Each stick is a right: possession, control, enjoyment, exclusion, disposition. Remove one, the bundle shrinks.',
};

const METAPHOR_GPS_VS_FORTUNE_TELLER = {
  visual: 'Think of this situation like a GPS vs. a Fortune Teller. A GPS shows you where roads actually exist right now. A Fortune Teller claims to see roads that might appear in the future. Your license is a GPS - it lets you show buyers what the property records and disclosures reveal today.',
  auditory: 'Think of this situation like a GPS vs. a Fortune Teller. A GPS speaks facts: turn left here, the road is paved. A Fortune Teller whispers predictions about where the road might go next year. Your license gives you the GPS voice, not the crystal ball.',
  kinesthetic: 'Think of this situation like a GPS vs. a Fortune Teller. Imagine holding two tools: a GPS in one hand showing real roads, and a crystal ball in the other claiming to predict traffic five years from now. Your license puts the GPS in your hand - you can show buyers the existing map of comparable sales, disclosures, and property records. The moment you start predicting what a property will be worth in the future, you have dropped the GPS and picked up the crystal ball.',
};

const METAPHOR_SAFETY_NET = {
  visual: 'The Safety Net: check your units (dollars, percentages, years) at each step. If units don\'t match, you\'ve made an error.',
  auditory: 'The Safety Net: listen for numbers that echo back. If the question says 6% annually, your answer must reflect 6% - not 60% or 0.6%.',
  kinesthetic: 'The Safety Net: before selecting, physically trace through each calculation step. If a number appears unchanged, you may have skipped a step.',
};

const METAPHOR_MAP_VS_FORTUNE = {
  visual: 'Think of this situation like holding a detailed map in one hand and a crystal ball in the other. The map shows real terrain - comparable sales, property records, neighborhood history. The crystal ball claims to show what the terrain will look like years from now. Your license authorizes you to read the map, not gaze into the crystal ball.',
  auditory: 'Think of this situation like two different voices in your ear. One voice reads from a map of recorded facts - past sales, current conditions, documented history. The other voice whispers predictions about an unknowable future. Your license amplifies the map-reader, not the fortune teller.',
  kinesthetic: 'Think of this situation like a GPS vs. a Fortune Teller. Imagine physically handing a buyer two documents: one is a stack of comparable sales and property disclosures, the other is a crystal ball promise about future appreciation. Your license lets you hand over the documents. The moment you hand over crystal ball promises, you have crossed the line.',
};

// === STRICT SECTION-BASED METAPHOR SELECTOR ===
// Uses switch statement to GUARANTEE correct metaphor for each section
// NO FALLBACK TO BUNDLE OF STICKS - returns null for unknown sections
function getTeachingMetaphor(
  question: Question, 
  learnerType?: 'visual' | 'auditory' | 'kinesthetic',
  learnerMethod?: 'metaphors' | 'logic' | 'repetition'
): string | null {
  // === DEBUG LOGGING: Force visibility of section and learner style ===
  console.log(`DEBUG: Section ID is: ${question.section || 'UNDEFINED'}`);
  console.log(`DEBUG: Learner Style is: ${learnerType || 'UNDEFINED'}`);
  console.log(`DEBUG: Learner Method is: ${learnerMethod || 'UNDEFINED'}`);
  
  // If learner prefers logic or repetition over metaphors, skip metaphors entirely
  if (learnerMethod && learnerMethod !== 'metaphors') {
    console.log(`DEBUG: Skipping metaphor - learnerMethod is ${learnerMethod}`);
    return null;
  }
  
  const section = (question.section || '').toUpperCase().trim();
  const questionText = (question.questionText || '').toLowerCase();
  const type = learnerType || 'kinesthetic'; // Default to kinesthetic if not specified
  
  // === TOPIC-CHECK GUARDRAIL (Section-Aware) ===
  // Only apply GPS guardrail for Sections IV and V (Agency/Contracts), NOT Section I
  // Section I should ALWAYS use Bundle of Sticks for property rights questions
  const agencyKeywords = ['predict', 'future value', 'guarantee', 'appreciate', 'depreciate', 'investment advice'];
  const hasAgencyKeywords = agencyKeywords.some(keyword => questionText.includes(keyword));
  
  // Only force GPS for agency-related sections (IV, V), not property sections (I, II)
  if (hasAgencyKeywords && (section === 'IV' || section === 'V')) {
    console.log(`[GUARDRAIL TRIGGERED] Agency keywords detected in Section ${section}: forcing GPS vs Fortune Teller`);
    console.log(`[Metaphor Triggered: GPS_VS_FORTUNE_TELLER] for [Section: ${section}]`);
    return METAPHOR_GPS_VS_FORTUNE_TELLER[type];
  }
  
  // === STRICT SECTION SWITCH STATEMENT ===
  let selectedMetaphor: string | null = null;
  let metaphorName = 'NONE';
  
  switch (section) {
    case 'I':
      // Section I: Property Characteristics → Bundle of Sticks ONLY
      selectedMetaphor = METAPHOR_BUNDLE_OF_STICKS[type];
      metaphorName = 'BUNDLE_OF_STICKS';
      break;
      
    case 'IV':
      // Section IV: Agency → GPS vs Fortune Teller (agency duties)
      selectedMetaphor = METAPHOR_GPS_VS_FORTUNE_TELLER[type];
      metaphorName = 'GPS_VS_FORTUNE_TELLER';
      break;
      
    case 'V':
      // Section V: Contracts → GPS vs Fortune Teller ONLY (HARD-CODED FOR TESTING)
      console.log(`DEBUG: Section V detected - FORCING GPS vs Fortune Teller metaphor`);
      selectedMetaphor = METAPHOR_GPS_VS_FORTUNE_TELLER[type];
      metaphorName = 'GPS_VS_FORTUNE_TELLER';
      break;
      
    case 'VII':
      // Section VII: Math → Safety Net ONLY
      selectedMetaphor = METAPHOR_SAFETY_NET[type];
      metaphorName = 'SAFETY_NET';
      break;
      
    default:
      // UNKNOWN SECTION: Return null - AI will use generic Socratic question
      // DO NOT default to Bundle of Sticks
      console.log(`[Metaphor Triggered: NONE] for [Section: ${section || 'UNKNOWN'}] - using generic Socratic question`);
      return null;
  }
  
  // === VERIFICATION LOGGING ===
  console.log(`[Metaphor Triggered: ${metaphorName}] for [Section: ${section}]`);
  
  return selectedMetaphor;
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

// === GENERATE REINFORCEMENT FACT (20% of correct answers) ===
async function generateReinforcementFact(question: Question): Promise<string | null> {
  // Only trigger 20% of the time
  if (Math.random() > 0.2) return null;
  
  const topic = question.topic || 'this concept';
  const explanation = question.explanation || '';
  
  const prompt = `The student just answered a Texas Real Estate exam question correctly about "${topic}".

Context: ${explanation.substring(0, 200)}

Write ONE sentence (max 25 words) that:
1. Starts with "Correct."
2. Provides a memorable fact about this topic that will help on the exam
3. Ends with "Ready for the next one?"

Example format: "Correct. Remember, in Texas, [relevant fact]. Ready for the next one?"`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      config: {
        maxOutputTokens: 60,
        temperature: 0.5,
      },
    });
    
    let text = response.text?.trim() || null;
    if (text && !text.startsWith('Correct')) {
      text = 'Correct. ' + text;
    }
    return text;
  } catch (error) {
    console.error('Error generating reinforcement fact:', error);
    return `Correct. Remember this principle for the exam. Ready for the next one?`;
  }
}

// === KINESTHETIC CALL-TO-ACTION QUESTIONS ===
// Physical action questions for kinesthetic learners
const KINESTHETIC_CALL_TO_ACTIONS = [
  'If you were the agent right now, what physical document would you hand this buyer to show them the "map" of the area instead of guessing the future?',
  'If you were sitting across from this buyer, what stack of papers would you slide across the table to give them facts, not fortune-telling?',
  'Picture yourself at the closing table. What document would you physically point to that shows historical data rather than future predictions?',
];

// === NARRATIVE FORMAT HELPER ===
// Formats metaphor into proper narrative with kinesthetic call-to-action
function formatNarrativeResponse(
  metaphor: string, 
  learnerType?: 'visual' | 'auditory' | 'kinesthetic'
): string {
  // Pick a kinesthetic call-to-action based on content hash for consistency
  const callToAction = KINESTHETIC_CALL_TO_ACTIONS[0];
  
  // Combine narrative metaphor with kinesthetic question
  return `${metaphor}\n\n${callToAction}`;
}

// === RESPONSE VERIFICATION & CLEANING ===
// Ensures response contains story + question, removes code artifacts
function verifyAndCleanResponse(
  responseText: string, 
  teachingMetaphor: string | null,
  learnerType?: 'visual' | 'auditory' | 'kinesthetic'
): string {
  // === CODE LEAK DETECTION: Remove parentheses with technical labels ===
  // Pattern: (word, word) or (word/word) - these are code-style labels
  const codePatterns = [
    /\([a-z]+,\s*[a-z\s]+\)/gi,  // (contracts, historical data)
    /\([a-z]+\/[a-z]+\)/gi,      // (facts/history)
    /\s*-\s*\(/g,                // " - (" separator before labels
    /The Map vs\.? The Fortune:?\s*/gi,  // Remove raw label prefix
    /GPS vs\.? Fortune Teller:?\s*/gi,   // Remove raw label prefix when at start
  ];
  
  let cleanedText = responseText;
  for (const pattern of codePatterns) {
    cleanedText = cleanedText.replace(pattern, ' ').trim();
  }
  
  // Clean up double spaces
  cleanedText = cleanedText.replace(/\s{2,}/g, ' ').trim();
  
  // === STORY VERIFICATION: Check for narrative indicators ===
  const storyIndicators = ['think of', 'imagine', 'picture', 'like a', 'as if', 'holding', 'hand', 'sitting'];
  const hasStory = storyIndicators.some(ind => cleanedText.toLowerCase().includes(ind));
  
  // === QUESTION VERIFICATION: Must end with a question ===
  const hasQuestion = cleanedText.includes('?');
  
  // If missing story or question, rebuild with narrative metaphor
  if (!hasStory || !hasQuestion) {
    if (teachingMetaphor) {
      console.log('VERIFICATION: Response missing story or question, rebuilding with narrative');
      return formatNarrativeResponse(teachingMetaphor, learnerType);
    }
  }
  
  // === KINESTHETIC ENHANCEMENT: Add call-to-action if missing for kinesthetic learners ===
  if (learnerType === 'kinesthetic' && !cleanedText.toLowerCase().includes('document')) {
    if (!cleanedText.includes(KINESTHETIC_CALL_TO_ACTIONS[0].substring(0, 20))) {
      cleanedText = `${cleanedText}\n\n${KINESTHETIC_CALL_TO_ACTIONS[0]}`;
    }
  }
  
  return cleanedText;
}

// === ANTI-HALLUCINATION: Fallback when explanation is empty ===
async function generateFallbackExplanation(question: Question): Promise<string> {
  const prompt = `You are a Texas Real Estate exam expert. A student missed this question:

"${question.questionText}"

The correct answer is: "${(question.options as Record<string, string>)[question.correctAnswer.toLowerCase()]}"

Using your knowledge of Texas Real Estate law and the Pearson VUE exam outline, explain in 2 sentences (max 40 words) why this is the correct answer. Be specific and cite the legal principle involved.`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      config: {
        maxOutputTokens: 80,
        temperature: 0.3,
      },
    });
    
    return response.text?.trim() || "The correct answer follows established Texas Real Estate law.";
  } catch (error) {
    console.error('Error generating fallback explanation:', error);
    return "The correct answer follows established Texas Real Estate law.";
  }
}

export async function generateSocraticResponse(request: SocraticMentorRequest): Promise<SocraticMentorResponse> {
  const { question, userSelectedAnswer, isCorrect, userMessage, conversationHistory, isNewSession, timeSpent, sessionHistory, learnerType, learnerMethod } = request;
  
  // === PROFILE LOCK: Hard-bind learner profile check for EVERY wrong answer ===
  // These 3 variables MUST be checked before generating any Socratic response
  console.log(`╔══════════════════════════════════════════════════════════╗`);
  console.log(`║ PROFILE LOCK CHECK - Learner Variables                   ║`);
  console.log(`╠══════════════════════════════════════════════════════════╣`);
  console.log(`║ learnerType:   ${learnerType || 'NOT SET (will use default)'}`);
  console.log(`║ learnerMethod: ${learnerMethod || 'NOT SET (will use default)'}`);
  console.log(`║ Metaphor Required: ${learnerMethod === 'metaphors' ? 'YES - STRICT' : 'NO'}`);
  console.log(`╚══════════════════════════════════════════════════════════╝`);
  
  // === SUCCESS STATE: Handle correct answers with occasional reinforcement ===
  if (isCorrect) {
    const reinforcement = await generateReinforcementFact(question);
    if (reinforcement) {
      return {
        response: reinforcement,
        isFirstPrompt: true,
        isReinforcementFact: true,
      };
    }
    // If no reinforcement (80% of time), return empty - caller handles green check
    return {
      response: '',
      isFirstPrompt: true,
      isReinforcementFact: false,
    };
  }
  
  // Session Memory Reset: If this is a new session, ignore conversation history
  const effectiveHistory = isNewSession ? [] : (conversationHistory || []);
  const isFirstPrompt = effectiveHistory.length === 0;
  
  // Extract explicit answer texts including explanation
  const { questionText, wrongAnswerText, correctAnswerText, wrongAnswerLetter, correctAnswerLetter, explanation } = 
    extractAnswerTexts(question, userSelectedAnswer);
  
  // === ANTI-HALLUCINATION CHECK ===
  let effectiveExplanation = explanation;
  if (!explanation || explanation.trim().length < 10) {
    console.log('Anti-Hallucination: Empty explanation, generating fallback...');
    effectiveExplanation = await generateFallbackExplanation(question);
  }
  
  // === COGNITIVE DETECTION ===
  // Detect math questions by keywords since mathInvolved may not be in schema
  const isMathQuestion = /\$|%|calculate|commission|price|amount|loan|interest|payment|rate|percentage|multiply|divide/i.test(questionText);
  const isComplexQuestion = question.difficulty === 'hard' || 
    question.cognitiveLevel === 'analysis' || 
    question.cognitiveLevel === 'application';
  
  let cognitiveDetection: CognitiveDetection = { type: 'none' };
  
  // Check for anchoring bias (math questions)
  const anchoringResult = detectAnchoringBias(questionText, wrongAnswerText, correctAnswerText, isMathQuestion);
  if (anchoringResult.detected) {
    cognitiveDetection = { type: 'anchoring_bias', anchoredNumber: anchoringResult.anchoredNumber };
  }
  // Check for rushing (under 10 seconds on complex questions)
  else if (detectRushing(timeSpent, isComplexQuestion)) {
    cognitiveDetection = { type: 'rushing', timeSpent };
  }
  // Check for repeated conceptual error
  else if (sessionHistory && sessionHistory.length > 0) {
    const repeatedResult = detectRepeatedError(question, sessionHistory);
    if (repeatedResult.detected) {
      cognitiveDetection = { type: 'repeated_error', repeatedConcept: repeatedResult.repeatedConcept };
    }
  }
  
  // Build cognitive-aware prefix if detection occurred
  const cognitivePrefix = buildCognitivePrompt(cognitiveDetection, wrongAnswerText, correctAnswerText, effectiveExplanation);
  
  // === TEACHING METAPHOR: Get relevant metaphor based on learner profile ===
  const teachingMetaphor = getTeachingMetaphor(question, learnerType, learnerMethod);
  
  // === MODULAR CASCADE: Build 3 SEPARATE blocks ===
  // Block 1 (Fact): The authoritative explanation from the database (or fallback)
  // STRICT METAPHOR REQUIREMENT: If learnerMethod is 'metaphors', metaphor is MANDATORY
  let metaphorAddendum = '';
  if (teachingMetaphor) {
    if (learnerMethod === 'metaphors') {
      // MANDATORY: Must include metaphor in response
      metaphorAddendum = `\n\n**MANDATORY TEACHING METAPHOR** (YOU MUST USE THIS IN YOUR RESPONSE): ${teachingMetaphor}`;
    } else {
      metaphorAddendum = `\n\nTEACHING METAPHOR (use if helpful): ${teachingMetaphor}`;
    }
  }
  const block1Fact = `AUTHORITATIVE FACT: ${effectiveExplanation}${metaphorAddendum}`;
  
  // Block 2 (Logical Error Analysis): What the student confused
  const block2Analysis = `LOGICAL ERROR ANALYSIS:
Question: "${questionText}"
Student chose (${wrongAnswerLetter}): "${wrongAnswerText}"
Correct answer: "${correctAnswerText}"
The student confused this choice with the correct legal principle. What specific boundary distinguishes them?`;

  // Build messages array with SEPARATE parts for each block
  const messages: { role: 'user' | 'model'; parts: { text: string }[] }[] = [];
  
  // Add conversation history (if not a new session)
  for (const msg of effectiveHistory) {
    messages.push({
      role: msg.role,
      parts: [{ text: msg.text }],
    });
  }
  
  // Prepend cognitive detection instructions if applicable
  const systemPromptWithCognitive = cognitivePrefix 
    ? `${cognitivePrefix}\n\n${MODULAR_SYSTEM_PROMPT}`
    : MODULAR_SYSTEM_PROMPT;
  
  if (isFirstPrompt) {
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
    const taskInstruction = cognitivePrefix 
      ? `[BLOCK 3 - TASK]\n${cognitivePrefix}\n\nUsing the FACT and ANALYSIS above, respond in EXACTLY 2 sentences as instructed. Maximum 40 words total.`
      : `[BLOCK 3 - TASK]\nUsing the FACT and ANALYSIS above, identify the logical error in ONE sentence. Then ask ONE Socratic question. Maximum 40 words total.`;
    messages.push({
      role: 'user',
      parts: [{ text: taskInstruction }],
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
║ Time Spent: ${timeSpent !== undefined ? timeSpent + 's' : 'N/A'}
║ Session Mistakes: ${sessionHistory?.length || 0}
╠═══════════════════════════════════════════════════════════════╣
║ COGNITIVE DETECTION: ${cognitiveDetection.type.toUpperCase()}
${cognitiveDetection.type === 'anchoring_bias' ? `║ Anchored Number: ${cognitiveDetection.anchoredNumber}` : ''}
${cognitiveDetection.type === 'rushing' ? `║ Time Spent: ${cognitiveDetection.timeSpent}s` : ''}
${cognitiveDetection.type === 'repeated_error' ? `║ Repeated Concept: ${cognitiveDetection.repeatedConcept}` : ''}
╠═══════════════════════════════════════════════════════════════╣
║ BLOCK 1 (FACT):
${block1Fact}
╠═══════════════════════════════════════════════════════════════╣
║ BLOCK 2 (ANALYSIS):
${block2Analysis}
╠═══════════════════════════════════════════════════════════════╣
║ BLOCK 3 (SOCRATIC GUARDRAIL):
${systemPromptWithCognitive}
╚═══════════════════════════════════════════════════════════════╝
`;
  
  // Log the assembled prompt to console
  console.log(testLog);
  
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: messages,
      config: {
        systemInstruction: systemPromptWithCognitive,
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
    
    // === POST-PROCESSING METAPHOR VERIFICATION ===
    // STRICT ENFORCEMENT: If learnerMethod is 'metaphors' and we have a teachingMetaphor,
    // verify the response contains metaphor-like content. If not, REPLACE with metaphor + question.
    if (learnerMethod === 'metaphors' && teachingMetaphor) {
      // Check for metaphor keywords that indicate a metaphor was used
      const metaphorKeywords = ['like', 'imagine', 'picture', 'think of', 'as if', 'similar to', 'bundle', 'sticks', 'pilot', 'controller'];
      const hasMetaphorContent = metaphorKeywords.some(keyword => 
        responseText.toLowerCase().includes(keyword)
      );
      
      if (!hasMetaphorContent) {
        // OVERRIDE: Replace with guaranteed metaphor response (use full narrative)
        console.log('METAPHOR ENFORCEMENT: Response missing metaphor, overriding with narrative metaphor');
        responseText = formatNarrativeResponse(teachingMetaphor, learnerType);
      }
    }
    
    // === STRICT VERIFICATION: Ensure response contains story + question, not just terms ===
    responseText = verifyAndCleanResponse(responseText, teachingMetaphor, learnerType);
    
    return {
      response: responseText,
      isFirstPrompt,
      testLog,
      cognitiveDetection: cognitiveDetection.type !== 'none' ? cognitiveDetection : undefined,
    };
  } catch (error) {
    console.error('Error generating Socratic response:', error);
    // STRICT FALLBACK: Use narrative metaphor if required
    if (learnerMethod === 'metaphors' && teachingMetaphor) {
      return {
        response: formatNarrativeResponse(teachingMetaphor, learnerType),
        isFirstPrompt,
        cognitiveDetection: cognitiveDetection.type !== 'none' ? cognitiveDetection : undefined,
      };
    }
    throw error;
  }
}

export async function generateInitialReasoningPrompt(question: Question, userSelectedAnswer: string, timeSpent?: number, sessionHistory?: SessionMistake[]): Promise<{ prompt: string; cognitiveDetection?: CognitiveDetection }> {
  const { questionText, wrongAnswerText, correctAnswerText, wrongAnswerLetter, correctAnswerLetter, explanation } = 
    extractAnswerTexts(question, userSelectedAnswer);
  
  // === ANTI-HALLUCINATION CHECK ===
  let effectiveExplanation = explanation;
  if (!explanation || explanation.trim().length < 10) {
    console.log('Anti-Hallucination: Empty explanation, generating fallback...');
    effectiveExplanation = await generateFallbackExplanation(question);
  }
  
  // === COGNITIVE DETECTION ===
  // Detect math questions by keywords since mathInvolved may not be in schema
  const isMathQuestion = /\$|%|calculate|commission|price|amount|loan|interest|payment|rate|percentage|multiply|divide/i.test(questionText);
  const isComplexQuestion = question.difficulty === 'hard' || 
    question.cognitiveLevel === 'analysis' || 
    question.cognitiveLevel === 'application';
  
  let cognitiveDetection: CognitiveDetection = { type: 'none' };
  
  // Check for anchoring bias
  const anchoringResult = detectAnchoringBias(questionText, wrongAnswerText, correctAnswerText, isMathQuestion);
  if (anchoringResult.detected) {
    cognitiveDetection = { type: 'anchoring_bias', anchoredNumber: anchoringResult.anchoredNumber };
  }
  // Check for rushing
  else if (detectRushing(timeSpent, isComplexQuestion)) {
    cognitiveDetection = { type: 'rushing', timeSpent };
  }
  // Check for repeated error
  else if (sessionHistory && sessionHistory.length > 0) {
    const repeatedResult = detectRepeatedError(question, sessionHistory);
    if (repeatedResult.detected) {
      cognitiveDetection = { type: 'repeated_error', repeatedConcept: repeatedResult.repeatedConcept };
    }
  }
  
  // Build cognitive-aware prefix
  const cognitivePrefix = buildCognitivePrompt(cognitiveDetection, wrongAnswerText, correctAnswerText, effectiveExplanation);
  const systemPromptWithCognitive = cognitivePrefix 
    ? `${cognitivePrefix}\n\n${MODULAR_SYSTEM_PROMPT}`
    : MODULAR_SYSTEM_PROMPT;
  
  // === TEACHING METAPHOR: Get metaphor based on section (default to kinesthetic for initial prompt) ===
  const teachingMetaphor = getTeachingMetaphor(question, 'kinesthetic', 'metaphors');
  console.log(`DEBUG: generateInitialReasoningPrompt - teachingMetaphor: ${teachingMetaphor ? teachingMetaphor.substring(0, 50) + '...' : 'NULL'}`);
  
  // === MODULAR CASCADE: Build 3 SEPARATE blocks ===
  const metaphorAddendum = teachingMetaphor ? `\n\n**MANDATORY METAPHOR**: ${teachingMetaphor}` : '';
  const block1Fact = `AUTHORITATIVE FACT: ${effectiveExplanation}${metaphorAddendum}`;
  const block2Analysis = `LOGICAL ERROR ANALYSIS:
Question: "${questionText}"
Student chose (${wrongAnswerLetter}): "${wrongAnswerText}"
Correct answer: "${correctAnswerText}"
The student confused this choice with the correct legal principle.`;

  // Build multi-turn messages for modular cascade
  const taskInstruction = cognitivePrefix 
    ? `[BLOCK 2 - ANALYSIS]\n${block2Analysis}\n\n${cognitivePrefix}\n\n[TASK] Respond in EXACTLY 2 sentences as instructed. Maximum 40 words.`
    : `[BLOCK 2 - ANALYSIS]\n${block2Analysis}\n\n[TASK] Identify the logical error and ask ONE Socratic question. Maximum 40 words.`;
    
  const messages: { role: 'user' | 'model'; parts: { text: string }[] }[] = [
    { role: 'user', parts: [{ text: `[BLOCK 1 - FACT]\n${block1Fact}` }] },
    { role: 'model', parts: [{ text: 'Fact received.' }] },
    { role: 'user', parts: [{ text: taskInstruction }] },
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
║ Time Spent: ${timeSpent !== undefined ? timeSpent + 's' : 'N/A'}
║ Cognitive Detection: ${cognitiveDetection.type.toUpperCase()}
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
        systemInstruction: systemPromptWithCognitive,
        maxOutputTokens: 80,
        temperature: 0.4,
      },
    });
    
    let responseText = response.text?.trim();
    if (!responseText || responseText.length < 20) {
      // FALLBACK: Use narrative metaphor if available
      const fallbackText = teachingMetaphor 
        ? formatNarrativeResponse(teachingMetaphor, 'kinesthetic')
        : `What legal boundary separates your choice from the correct answer?`;
      console.log(`DEBUG: AI response too short, using narrative fallback`);
      return { 
        prompt: fallbackText,
        cognitiveDetection: cognitiveDetection.type !== 'none' ? cognitiveDetection : undefined,
      };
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
    
    // === VERIFY AND CLEAN: Ensure proper narrative format ===
    responseText = verifyAndCleanResponse(responseText, teachingMetaphor, 'kinesthetic');
    
    return { 
      prompt: responseText,
      cognitiveDetection: cognitiveDetection.type !== 'none' ? cognitiveDetection : undefined,
    };
  } catch (error) {
    console.error('Error generating initial prompt:', error);
    // FALLBACK: Use narrative metaphor if available
    const fallbackText = teachingMetaphor 
      ? formatNarrativeResponse(teachingMetaphor, 'kinesthetic')
      : `What legal boundary separates your choice from the correct answer?`;
    console.log(`DEBUG: AI error, using narrative fallback`);
    return { 
      prompt: fallbackText,
      cognitiveDetection: cognitiveDetection.type !== 'none' ? cognitiveDetection : undefined,
    };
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

// === GLOBAL MODE: Handle general real estate questions with narrative style ===
export async function generateGlobalModeResponse(
  userQuestion: string,
  learnerType?: 'visual' | 'auditory' | 'kinesthetic'
): Promise<string> {
  const type = learnerType || 'kinesthetic';
  
  // Build a narrative-focused system prompt
  const systemPrompt = `You are a Texas Real Estate exam mentor who teaches through storytelling and metaphors.

RESPONSE STYLE REQUIREMENTS:
1. Start every explanation with "Think of it like..." or "Imagine..." to create a narrative
2. Use vivid, relatable analogies (GPS vs Fortune Teller, Bundle of Sticks, Safety Net)
3. Connect abstract legal concepts to physical, tangible experiences
4. Keep responses conversational and under 100 words
5. End with a thought-provoking question to deepen understanding
6. NEVER use bullet points, numbered lists, or academic formatting
7. NEVER give generic definitions - always use metaphors

LEARNER TYPE: ${type.toUpperCase()}
- Visual learners: Use imagery and "picture this" scenarios
- Auditory learners: Use dialogue and "listen to this" scenarios  
- Kinesthetic learners: Use "imagine holding" and physical action scenarios

You are answering a general question about Texas real estate. Explain the concept using your narrative storytelling style.`;

  const userPrompt = `Student asks: "${userQuestion}"

Explain this concept using a narrative metaphor. Start with "Think of it like..." and end with a question.`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
      config: {
        systemInstruction: systemPrompt,
        maxOutputTokens: 200,
        temperature: 0.6,
      },
    });
    
    let responseText = response.text?.trim();
    if (!responseText || responseText.length < 20) {
      return "Think of Texas real estate law like a recipe book - each chapter has specific ingredients and steps. What specific ingredient would you like to explore?";
    }
    
    // Ensure response starts with narrative opener
    if (!responseText.toLowerCase().startsWith('think of') && 
        !responseText.toLowerCase().startsWith('imagine')) {
      responseText = `Think of it this way: ${responseText}`;
    }
    
    // Ensure response ends with a question
    if (!responseText.includes('?')) {
      responseText += " What aspect of this would you like to explore further?";
    }
    
    return responseText;
  } catch (error) {
    console.error('Error generating global mode response:', error);
    return "Think of Texas real estate law like a map with many roads. Each topic leads to different destinations. What specific path would you like to explore?";
  }
}
