import { GoogleGenAI } from "@google/genai";
import type { Question } from "@shared/schema";

const ai = new GoogleGenAI({
  apiKey: process.env.AI_INTEGRATIONS_GEMINI_API_KEY,
  httpOptions: {
    apiVersion: "",
    baseUrl: process.env.AI_INTEGRATIONS_GEMINI_BASE_URL,
  },
});

// === SIGNAL TYPES ===
export type SignalType = 'math' | 'legal' | 'keyword' | 'acreage' | 'hierarchy';

export interface AnalyzerResult {
  signal: SignalType;
  confidence: number;
  keywords: string[];
  visualAnchor: string | null;
}

export interface ResponderResult {
  response: string;
  metaphorStyle: 'analytical' | 'narrative';
  visualAnchor: string | null;
}

export interface ValidatorResult {
  isValid: boolean;
  revisedResponse?: string;
  violations: string[];
}

export interface OrchestratorRequest {
  question: Question;
  userSelectedAnswer: string;
  learnerStyle?: 'analytical' | 'narrative';
  displayedLabel?: string;
}

export interface OrchestratorResponse {
  response: string;
  signal: SignalType;
  visualAnchor: string | null;
  metaphorStyle: 'analytical' | 'narrative';
}

// === VISUAL ANCHOR MAPPING ===
const VISUAL_ANCHOR_MAP: Record<SignalType, string> = {
  'math': '/assets/t-chart.svg',
  'acreage': '/assets/acreage-logic.svg',
  'legal': '/assets/texas-shield.svg',
  'hierarchy': '/assets/trec-hierarchy.svg',
  'keyword': '/assets/t-chart.svg', // Default to T-Chart for definitions
};

// === ANALYZER AGENT ===
// Classifies the error type based on question category and wrong answer
export function analyzeSignal(question: Question, userSelectedAnswer: string): AnalyzerResult {
  const questionText = (question.questionText || '').toLowerCase();
  const topic = (question.topic || '').toLowerCase();
  const section = (question.section || '').toLowerCase();
  const options = question.options as Record<string, string>;
  const wrongAnswer = (options[userSelectedAnswer.toLowerCase()] || '').toLowerCase();
  
  // Math Signal Detection
  const mathKeywords = [
    'calculate', 'percent', '%', 'commission', 'interest', 'price', 'rate',
    'appreciation', 'depreciation', 'prorate', 'loan', 'mortgage', 'payment',
    'amortization', 'equity', 'ltv', 'dti', 'points', 'yield', 'cap rate'
  ];
  
  // Acreage/Measurement Signal Detection
  const acreageKeywords = [
    'acre', 'section', 'township', 'square feet', 'sq ft', 'frontage',
    'legal description', 'lot', 'metes and bounds', 'plat', 'survey',
    'rectangular survey', 'government survey', 'quarter', '640', '43560'
  ];
  
  // TREC/Hierarchy Signal Detection
  const hierarchyKeywords = [
    'trec', 'commissioner', 'governor', 'license', 'licensing', 'enforcement',
    'real estate commission', 'broker', 'salesperson', 'sponsor', 'appointed'
  ];
  
  // Legal/Texas Rules Signal Detection  
  const legalKeywords = [
    'community property', 'separate property', 'homestead', 'spouse', 'marriage',
    'deed', 'title', 'lien', 'encumbrance', 'easement', 'covenant', 'restriction',
    'texas', 'statute', 'trec rule', 'disclosure', 'fiduciary'
  ];
  
  // Combine question text, topic, and wrong answer for analysis
  const fullText = `${questionText} ${topic} ${wrongAnswer}`;
  
  // Count keyword matches for each category
  const mathScore = mathKeywords.filter(k => fullText.includes(k)).length;
  const acreageScore = acreageKeywords.filter(k => fullText.includes(k)).length;
  const hierarchyScore = hierarchyKeywords.filter(k => fullText.includes(k)).length;
  const legalScore = legalKeywords.filter(k => fullText.includes(k)).length;
  
  // Check section for math
  if (section.includes('viii') || section.includes('8') || topic.includes('math')) {
    return {
      signal: acreageScore > mathScore ? 'acreage' : 'math',
      confidence: 0.9,
      keywords: acreageScore > mathScore ? acreageKeywords.filter(k => fullText.includes(k)) : mathKeywords.filter(k => fullText.includes(k)),
      visualAnchor: acreageScore > mathScore ? VISUAL_ANCHOR_MAP['acreage'] : VISUAL_ANCHOR_MAP['math'],
    };
  }
  
  // Determine highest scoring signal
  const scores = [
    { signal: 'math' as SignalType, score: mathScore },
    { signal: 'acreage' as SignalType, score: acreageScore },
    { signal: 'hierarchy' as SignalType, score: hierarchyScore },
    { signal: 'legal' as SignalType, score: legalScore },
  ];
  
  const topSignal = scores.sort((a, b) => b.score - a.score)[0];
  
  // If no strong signal, default to keyword
  if (topSignal.score === 0) {
    return {
      signal: 'keyword',
      confidence: 0.5,
      keywords: [],
      visualAnchor: null,
    };
  }
  
  return {
    signal: topSignal.signal,
    confidence: Math.min(topSignal.score / 3, 1),
    keywords: scores.find(s => s.signal === topSignal.signal)?.score ? 
      (topSignal.signal === 'math' ? mathKeywords : 
       topSignal.signal === 'acreage' ? acreageKeywords :
       topSignal.signal === 'hierarchy' ? hierarchyKeywords : legalKeywords
      ).filter(k => fullText.includes(k)) : [],
    visualAnchor: VISUAL_ANCHOR_MAP[topSignal.signal],
  };
}

// === RESPONDER AGENT ===
// Generates dynamic metaphors based on learner style and signal type
export async function generateDynamicResponse(
  question: Question,
  userSelectedAnswer: string,
  analyzerResult: AnalyzerResult,
  learnerStyle: 'analytical' | 'narrative' = 'narrative',
  displayedLabel?: string
): Promise<ResponderResult> {
  const options = question.options as Record<string, string>;
  const userLetter = userSelectedAnswer.toLowerCase();
  const correctLetter = question.correctAnswer.toLowerCase();
  const displayLabel = displayedLabel?.toUpperCase() || userLetter.toUpperCase();
  
  const styleInstruction = learnerStyle === 'analytical'
    ? `Use ANALYTICAL analogies: Step-by-step logic, formulas explained like recipes, cause-and-effect chains. Think spreadsheet logic.`
    : `Use NARRATIVE analogies: Real-life stories, everyday scenarios, relatable characters. Think "imagine you're at a restaurant" style.`;
  
  const signalContext = {
    'math': 'This is a MATH question. Focus on the calculation method, formula, or numerical relationship the student missed.',
    'acreage': 'This is an ACREAGE/MEASUREMENT question. Focus on land divisions, square footage conversions, or legal description logic.',
    'legal': 'This is a TEXAS LAW question. Focus on the legal distinction, rule, or Texas-specific requirement the student confused.',
    'hierarchy': 'This is a TREC/REGULATORY question. Focus on the organizational structure, licensing requirements, or enforcement chain.',
    'keyword': 'This is a TERMINOLOGY question. Focus on the precise definition or key distinction between similar terms.',
  };

  const systemPrompt = `You are a master Real Estate Mentor using the Socratic method. You guide students to understand WITHOUT giving away the answer.

LANGUAGE: Write at a 6th grade reading level. Short sentences. Everyday words.

STYLE: ${styleInstruction}

SIGNAL TYPE: ${signalContext[analyzerResult.signal]}

YOUR RESPONSE MUST:
1. Start by acknowledging what the student chose using *single asterisks* for emphasis
2. Identify the SPECIFIC confusion point (what concept did they mix up?)
3. Create a FRESH analogy that illuminates the key distinction
4. End with a Socratic question that leads them toward the correct principle (NOT the answer)

FORBIDDEN:
- Never reveal the correct answer letter
- Never say "the answer is..."
- Never be generic or vague

CONTEXT:
- Student chose: ${displayLabel}) "${options[userLetter] || ''}"
- Correct answer: ${correctLetter.toUpperCase()}) "${options[correctLetter] || ''}" (for your analysis ONLY - do NOT reveal)
- Topic: ${question.topic || 'Real Estate'}
- Keywords detected: ${analyzerResult.keywords.join(', ') || 'none'}`;

  const userPrompt = `QUESTION: ${question.questionText}

OPTIONS:
A) ${options['a'] || ''}
B) ${options['b'] || ''}
C) ${options['c'] || ''}
D) ${options['d'] || ''}

STUDENT'S WRONG ANSWER: ${displayLabel}) ${options[userLetter] || ''}

EXPLANATION (for your reference): ${question.explanation || 'Not provided'}

Generate a Socratic response that guides the student to discover their error. End with a thought-provoking question.`;

  try {
    const result = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: [{ role: "user", parts: [{ text: userPrompt }] }],
      config: {
        systemInstruction: systemPrompt,
        temperature: 0.7,
        maxOutputTokens: 1024,
      },
    });
    
    const responseText = result.text?.trim() || "Let's think about this differently. What principle were you applying when you chose that answer?";
    
    console.log(`[ORCHESTRATOR] Signal: ${analyzerResult.signal}, Style: ${learnerStyle}`);
    
    return {
      response: responseText,
      metaphorStyle: learnerStyle,
      visualAnchor: analyzerResult.visualAnchor,
    };
    
  } catch (error) {
    console.error('[ORCHESTRATOR RESPONDER ERROR]', error);
    return {
      response: "Walk me through your thinking. What made that answer feel right to you?",
      metaphorStyle: learnerStyle,
      visualAnchor: analyzerResult.visualAnchor,
    };
  }
}

// === VALIDATOR AGENT ===
// Cross-checks response to ensure Socratic integrity
export async function validateResponse(
  response: string,
  question: Question
): Promise<ValidatorResult> {
  const correctAnswer = question.correctAnswer.toLowerCase();
  const options = question.options as Record<string, string>;
  const correctText = options[correctAnswer] || '';
  
  const violations: string[] = [];
  
  // Check 1: Does response reveal the answer letter?
  const answerRevealPatterns = [
    new RegExp(`the (correct |right )?answer is ${correctAnswer}`, 'i'),
    new RegExp(`${correctAnswer.toUpperCase()}\\) is (correct|right)`, 'i'),
    new RegExp(`choose ${correctAnswer.toUpperCase()}`, 'i'),
    new RegExp(`select ${correctAnswer.toUpperCase()}`, 'i'),
  ];
  
  for (const pattern of answerRevealPatterns) {
    if (pattern.test(response)) {
      violations.push('ANSWER_REVEALED: Response directly states the correct answer');
    }
  }
  
  // Check 2: Does response contain the exact correct answer text in a revealing way?
  if (response.toLowerCase().includes(`the answer is "${correctText.toLowerCase()}"`) ||
      response.toLowerCase().includes(`correct answer is "${correctText.toLowerCase()}"`)) {
    violations.push('ANSWER_TEXT_REVEALED: Response quotes the correct answer text');
  }
  
  // Check 3: Does response end with a question? (Required for Socratic method)
  const endsWithQuestion = response.trim().endsWith('?');
  if (!endsWithQuestion) {
    violations.push('NO_SOCRATIC_QUESTION: Response should end with a guiding question');
  }
  
  // Check 4: Is the response too short to be educational?
  if (response.length < 100) {
    violations.push('TOO_SHORT: Response may not provide enough guidance');
  }
  
  // If major violations, try to revise
  if (violations.some(v => v.includes('ANSWER_REVEALED') || v.includes('ANSWER_TEXT_REVEALED'))) {
    return {
      isValid: false,
      violations,
      revisedResponse: "Let's approach this differently. Think about the key principle being tested here. What would change if we applied a different rule?",
    };
  }
  
  return {
    isValid: violations.length === 0,
    violations,
  };
}

// === MAIN ORCHESTRATOR ===
// Coordinates all three agents for the "Need Help" cascade flow
export async function orchestrateSocraticHelp(
  request: OrchestratorRequest
): Promise<OrchestratorResponse> {
  const { question, userSelectedAnswer, learnerStyle = 'narrative', displayedLabel } = request;
  
  // Step 1: Analyzer Agent
  const analyzerResult = analyzeSignal(question, userSelectedAnswer);
  console.log(`[ORCHESTRATOR] Analyzer: signal=${analyzerResult.signal}, confidence=${analyzerResult.confidence}`);
  
  // Step 2: Responder Agent
  const responderResult = await generateDynamicResponse(
    question,
    userSelectedAnswer,
    analyzerResult,
    learnerStyle,
    displayedLabel
  );
  
  // Step 3: Validator Agent
  const validatorResult = await validateResponse(responderResult.response, question);
  
  if (!validatorResult.isValid && validatorResult.revisedResponse) {
    console.log(`[ORCHESTRATOR] Validator flagged: ${validatorResult.violations.join(', ')}`);
    return {
      response: validatorResult.revisedResponse,
      signal: analyzerResult.signal,
      visualAnchor: analyzerResult.visualAnchor,
      metaphorStyle: responderResult.metaphorStyle,
    };
  }
  
  return {
    response: responderResult.response,
    signal: analyzerResult.signal,
    visualAnchor: analyzerResult.visualAnchor,
    metaphorStyle: responderResult.metaphorStyle,
  };
}

// === DETERMINE LEARNER STYLE FROM USER HISTORY ===
// Infers analytical vs narrative preference based on question history
export function inferLearnerStyle(
  topicHistory: { topic: string; correct: boolean }[]
): 'analytical' | 'narrative' {
  if (!topicHistory || topicHistory.length < 5) {
    return 'narrative'; // Default for new users
  }
  
  // Check if user does better on math-heavy topics (suggests analytical learner)
  const mathTopics = topicHistory.filter(h => 
    h.topic.toLowerCase().includes('math') || 
    h.topic.toLowerCase().includes('calculation') ||
    h.topic.toLowerCase().includes('commission') ||
    h.topic.toLowerCase().includes('proration')
  );
  
  const legalTopics = topicHistory.filter(h =>
    h.topic.toLowerCase().includes('law') ||
    h.topic.toLowerCase().includes('contract') ||
    h.topic.toLowerCase().includes('agency') ||
    h.topic.toLowerCase().includes('property')
  );
  
  if (mathTopics.length === 0 && legalTopics.length === 0) {
    return 'narrative';
  }
  
  const mathAccuracy = mathTopics.length > 0 
    ? mathTopics.filter(h => h.correct).length / mathTopics.length 
    : 0;
    
  const legalAccuracy = legalTopics.length > 0
    ? legalTopics.filter(h => h.correct).length / legalTopics.length
    : 0;
  
  // If user is stronger at math, they're likely analytical; if stronger at law, narrative
  return mathAccuracy > legalAccuracy ? 'analytical' : 'narrative';
}
