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
export type SignalType = 'math' | 'legal' | 'keyword' | 'acreage' | 'hierarchy' | 'amortization' | 'rights' | 'fiduciary';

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
  recentMathAnswers?: string[]; // For anchoring bias detection
}

export interface OrchestratorResponse {
  response: string;
  signal: SignalType;
  visualAnchor: string | null;
  metaphorStyle: 'analytical' | 'narrative';
  anchoringBiasNudge?: string | null; // Cognitive bias detection
}

// === ANCHORING BIAS DETECTION ===
// Detects when students repeatedly focus on the same distractor number in math questions
export interface AnchoringBiasResult {
  detected: boolean;
  repeatedValue: string | null;
  nudgeMessage: string | null;
}

export function detectAnchoringBias(
  recentMathAnswers: string[],
  currentAnswer: string,
  question: Question
): AnchoringBiasResult {
  if (!recentMathAnswers || recentMathAnswers.length < 2) {
    return { detected: false, repeatedValue: null, nudgeMessage: null };
  }
  
  // Extract numbers from recent answers
  const extractNumbers = (text: string): string[] => {
    const matches = text.match(/\$?[\d,]+(?:\.\d+)?%?/g) || [];
    return matches.map(m => m.replace(/[$,%]/g, '').replace(/,/g, ''));
  };
  
  const options = question.options as Record<string, string>;
  const currentAnswerText = options[currentAnswer.toLowerCase()] || currentAnswer;
  const currentNumbers = extractNumbers(currentAnswerText);
  
  // Count number occurrences across recent answers
  const allRecentNumbers: string[] = [];
  for (const answer of recentMathAnswers.slice(-3)) { // Look at last 3 answers
    const nums = extractNumbers(answer);
    allRecentNumbers.push(...nums);
  }
  
  // Check if current answer contains a number that appears frequently
  const numberCounts: Record<string, number> = {};
  for (const num of allRecentNumbers) {
    numberCounts[num] = (numberCounts[num] || 0) + 1;
  }
  
  // Find repeated number in current answer
  for (const num of currentNumbers) {
    if (numberCounts[num] && numberCounts[num] >= 2) {
      // This number has appeared multiple times - anchoring bias detected
      const context = question.questionText?.toLowerCase().includes('commission') ? 'Commission' :
                      question.questionText?.toLowerCase().includes('price') ? 'Sales Price' :
                      question.questionText?.toLowerCase().includes('interest') ? 'Interest' :
                      question.questionText?.toLowerCase().includes('loan') ? 'Loan Amount' :
                      'the key value';
      
      return {
        detected: true,
        repeatedValue: num,
        nudgeMessage: `I notice you're focusing on ${num}. How does that number relate to ${context}? Sometimes the first number we see isn't the one we need.`,
      };
    }
  }
  
  return { detected: false, repeatedValue: null, nudgeMessage: null };
}

// === VISUAL ANCHOR MAPPING ===
const VISUAL_ANCHOR_MAP: Record<SignalType, string> = {
  'math': '/assets/t-chart.svg',
  'acreage': '/assets/acreage-logic.png',
  'legal': '/assets/texas-shield.png',
  'hierarchy': '/assets/trec-hierarchy.svg',
  'keyword': '/assets/t-chart.svg', // Default to T-Chart for definitions
  'amortization': '/assets/seesaw-effect.png',
  'rights': '/assets/bundle-of-rights.png', // Bundle of Rights for property rights
  'fiduciary': '/assets/texas-shield.png', // Reuse Texas Shield for fiduciary duties
};

// === WARM WELCOME CONFIGURATION ===
// Maps sections to their introductory metaphors for 0% mastery warm welcomes
export interface WarmWelcomeConfig {
  title: string;
  metaphor: string;
  signal: SignalType;
}

export const SECTION_WARM_WELCOMES: Record<string, WarmWelcomeConfig> = {
  'I': {
    title: 'Real Property Rights',
    metaphor: `Owning land isn't just about the dirt; it's about the rights that come with it.\n\nEach "stick" in your bundle represents a power you hold—like the right to exclude others or the right to sell (Disposition). If you lease your property, you're just temporarily handing someone the "Possession" stick!\n\n**You own the bundle. You choose which sticks to share.**`,
    signal: 'rights',
  },
  'II': {
    title: 'Land Use Controls',
    metaphor: `Before we explore restrictions, think of land like a shared neighborhood.\n\nZoning is the city's rulebook—what you CAN'T do. Deed restrictions are the HOA's rulebook—extra limits the original developer added. Both limit your 'Control Stick' from the bundle.\n\n**City rules trump HOA rules. Always check both.**`,
    signal: 'legal',
  },
  'III': {
    title: 'Property Valuation',
    metaphor: `Before we calculate value, here's the key insight.\n\nValue isn't what you paid or what you want—it's what a willing buyer would pay today. Appraisers use three approaches: what similar homes sold for (Sales Comparison), what it costs to rebuild (Cost), and what income it generates (Income).\n\n**The market decides value, not the seller.**`,
    signal: 'legal',
  },
  'IV': {
    title: 'Contracts & Closing',
    metaphor: `Before we review contracts, think of a real estate deal like building a bridge.\n\nThe contract is your blueprint—every detail matters. The earnest money shows you're serious. Option money buys you time to inspect. Missing a deadline can collapse the whole structure.\n\n**Deadlines are walls. Miss one, and the deal crumbles.**`,
    signal: 'legal',
  },
  'V': {
    title: 'Agency Relationships',
    metaphor: `Before we explore agency, picture a sports team.\n\nThe Legislature is the League Owner who writes the rulebook. TREC is the Referee who enforces rules. The Broker is your Coach who trains you. You're the Player.\n\nAs an agent, you owe OLDCAR duties to your client: Obedience, Loyalty, Disclosure, Confidentiality, Accounting, Reasonable Care.\n\n**Your client is the boss. Protect their interests above all.**`,
    signal: 'fiduciary',
  },
  'VI': {
    title: 'Financing',
    metaphor: `Before we talk loans, here's the big picture.\n\nA mortgage is a promise secured by the house. If you don't pay, the lender takes the house. The note is your IOU. The deed of trust gives the lender power to foreclose.\n\n**The house is collateral. No payments = no house.**`,
    signal: 'math',
  },
  'VII': {
    title: 'Real Estate Math Foundations',
    metaphor: `Before we calculate, let me share the core formula that powers most real estate math.\n\nPart ÷ Whole = Rate. Or rearranged: Part = Whole × Rate.\n\nCommission? Sales Price × Rate. Interest? Loan × Rate. Taxes? Value × Rate. It's the same formula wearing different hats.\n\n**Master Part ÷ Whole = Rate, and you've mastered 80% of real estate math.**`,
    signal: 'math',
  },
  'VIII': {
    title: 'Real Estate Calculations',
    metaphor: `Before you calculate anything, let me share a simple picture that makes loan math click.\n\nThink of your mortgage as a Seesaw. Even though your total payment stays the same every month, the balance inside shifts. Early on, you pay mostly interest (the money bag). As time goes on, the interest goes down and more of your money hits the principal (the house), building your equity faster!\n\n**The Seesaw always balances.** That's the golden rule of amortization.`,
    signal: 'amortization',
  },
};

// === ANALYZER AGENT ===
// Classifies the error type based on question category and wrong answer
export function analyzeSignal(question: Question, userSelectedAnswer: string): AnalyzerResult {
  const questionText = (question.questionText || '').toLowerCase();
  const topic = (question.topic || '').toLowerCase();
  const section = (question.section || '').toUpperCase();
  const options = question.options as Record<string, string>;
  const wrongAnswer = (options[userSelectedAnswer.toLowerCase()] || '').toLowerCase();
  
  // Check if this is a Section VIII (Math) question - use includes for robust matching
  const isMathSection = section.includes('VIII') || section.includes('8');
  
  // Check if answer options contain numbers (strong indicator of math question)
  const allOptionsText = Object.values(options).join(' ');
  const hasNumericOptions = /\$[\d,]+|\d+%|\d{2,}/.test(allOptionsText);
  
  // Strong math indicators in question text
  const hasCalculationPrompt = /calculate|how much|what is the|find the|what would|what will/.test(questionText);
  
  // Math Signal Detection
  const mathKeywords = [
    'calculate', 'percent', '%', 'commission', 'prorate', 'equity', 
    'ltv', 'dti', 'points', 'yield', 'cap rate', 'appreciation', 'depreciation',
    'interest rate', 'loan amount', 'mortgage payment', 'down payment'
  ];
  
  // Amortization-specific Signal Detection (higher priority for amortization-specific questions)
  const amortizationKeywords = [
    'amortization', 'amortize', 'amortized', 'monthly payment breakdown',
    'principal and interest', 'payment breakdown', 'early payments', 'late payments',
    'balloon payment', 'fully amortizing', 'negative amortization'
  ];
  
  // Acreage/Measurement Signal Detection
  const acreageKeywords = [
    'acre', 'township', 'square feet', 'sq ft', 'frontage',
    'legal description', 'metes and bounds', 'plat', 'survey',
    'rectangular survey', 'government survey', 'quarter section', '640 acres', '43560'
  ];
  
  // TREC/Hierarchy Signal Detection
  const hierarchyKeywords = [
    'trec', 'commissioner', 'governor', 'license', 'licensing', 'enforcement',
    'real estate commission', 'sponsor', 'appointed'
  ];
  
  // Legal/Texas Rules Signal Detection  
  const legalKeywords = [
    'community property', 'separate property', 'homestead', 'spouse', 'marriage',
    'inheritance', 'gift', 'inherited', 'gifted', 'before marriage', 'during marriage',
    'deed', 'title', 'lien', 'encumbrance', 'easement', 'covenant', 'restriction',
    'texas', 'statute', 'trec rule', 'disclosure', 'fiduciary', 'agency', 'agent',
    'listing agent', 'buyer agent', 'dual agency', 'misrepresentation', 'misleading'
  ];
  
  // Combine question text, topic, and wrong answer for analysis
  const fullText = `${questionText} ${topic} ${wrongAnswer}`;
  
  // Count keyword matches for each category
  const mathScore = mathKeywords.filter(k => fullText.includes(k)).length;
  const acreageScore = acreageKeywords.filter(k => fullText.includes(k)).length;
  const hierarchyScore = hierarchyKeywords.filter(k => fullText.includes(k)).length;
  const legalScore = legalKeywords.filter(k => fullText.includes(k)).length;
  const amortizationScore = amortizationKeywords.filter(k => fullText.includes(k)).length;
  
  // Section VIII questions: prioritize math/acreage signals
  if (isMathSection) {
    if (amortizationScore > 0) {
      return {
        signal: 'amortization',
        confidence: 0.9,
        keywords: amortizationKeywords.filter(k => fullText.includes(k)),
        visualAnchor: VISUAL_ANCHOR_MAP['amortization'],
      };
    }
    return {
      signal: acreageScore > mathScore ? 'acreage' : 'math',
      confidence: 0.9,
      keywords: acreageScore > mathScore ? acreageKeywords.filter(k => fullText.includes(k)) : mathKeywords.filter(k => fullText.includes(k)),
      visualAnchor: acreageScore > mathScore ? VISUAL_ANCHOR_MAP['acreage'] : VISUAL_ANCHOR_MAP['math'],
    };
  }
  
  // Non-Section-VIII: Only allow math signal if question has numeric options OR calculation prompt
  // This prevents agency/ethics questions from incorrectly showing math signals
  const isLikelyMathQuestion = hasNumericOptions || hasCalculationPrompt;
  const effectiveMathScore = isLikelyMathQuestion ? mathScore : 0;
  
  // Determine highest scoring signal (excluding weak math matches for non-Section-VIII)
  const scores = [
    { signal: 'math' as SignalType, score: effectiveMathScore },
    { signal: 'acreage' as SignalType, score: acreageScore },
    { signal: 'hierarchy' as SignalType, score: hierarchyScore },
    { signal: 'legal' as SignalType, score: legalScore },
    { signal: 'amortization' as SignalType, score: amortizationScore * 2 }, // Boost amortization priority
  ];
  
  const topSignal = scores.sort((a, b) => b.score - a.score)[0];
  
  // If no strong signal, default to keyword (no SVG shown)
  if (topSignal.score === 0) {
    return {
      signal: 'keyword',
      confidence: 0.5,
      keywords: [],
      visualAnchor: null,
    };
  }
  
  // Get keywords based on signal type
  const getKeywordsForSignal = (signal: SignalType): string[] => {
    switch (signal) {
      case 'math': return mathKeywords;
      case 'acreage': return acreageKeywords;
      case 'hierarchy': return hierarchyKeywords;
      case 'legal': return legalKeywords;
      case 'amortization': return amortizationKeywords;
      default: return [];
    }
  };

  return {
    signal: topSignal.signal,
    confidence: Math.min(topSignal.score / 3, 1),
    keywords: getKeywordsForSignal(topSignal.signal).filter(k => fullText.includes(k)),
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
  
  const questionText = (question.questionText || '').toLowerCase();
  
  const styleInstruction = learnerStyle === 'analytical'
    ? `Use ANALYTICAL analogies: Step-by-step logic, formulas explained like recipes, cause-and-effect chains. Think spreadsheet logic.`
    : `Use NARRATIVE analogies: Real-life stories, everyday scenarios, relatable characters. Think "imagine you're at a restaurant" style.`;
  
  // Special metaphor for property ownership questions
  const isPropertyOwnershipQuestion = questionText.includes('community') || 
    questionText.includes('separate property') || 
    questionText.includes('inheritance') || 
    questionText.includes('gift') ||
    questionText.includes('marriage');
  
  const propertyMetaphor = isPropertyOwnershipQuestion
    ? learnerStyle === 'analytical'
      ? ` Apply the TWO-CONTAINER RULE: Container 1 (Separate) = items owned BEFORE marriage + gifts/inheritance TO ONE SPOUSE. Container 2 (Community) = income/purchases DURING marriage. Classification depends on SOURCE and TIMING, not title.`
      : ` Use the "Personal Backpack vs. Shared Suitcase" story: Imagine you're packing for a trip WITH your spouse. Your personal backpack holds things you brought FROM HOME (before marriage) or special gifts just for YOU (inheritance, personal gifts). The shared suitcase holds everything you BOUGHT TOGETHER during the trip (marriage). When classifying property, ask: "Did this come from my backpack or our shared suitcase?"`
    : '';
  
  // Special metaphor for amortization questions
  const isAmortizationQuestion = questionText.includes('amortiz') || 
    questionText.includes('monthly payment') || 
    (questionText.includes('principal') && questionText.includes('interest'));
  
  const amortizationMetaphor = isAmortizationQuestion
    ? learnerStyle === 'analytical'
      ? ` Remember: Early Payments = High Interest, Low Principal. Late Payments = Low Interest, High Principal. As the loan balance shrinks, less interest accrues.`
      : ` Use the "Seesaw Effect" story: Think of your mortgage as a Seesaw. Even though your total payment stays the same every month, the balance inside shifts. Early on, you pay mostly interest (the money bag). As time goes on, the interest goes down and more of your money hits the principal (the house), building your equity faster!`
    : '';

  const signalContext: Record<SignalType, string> = {
    'math': 'This is a MATH question. Focus on the calculation method, formula, or numerical relationship the student missed.',
    'acreage': `This is an ACREAGE/MEASUREMENT question. Think of a Section like a square mile of Texas land. It's always 640 acres. When you see a legal description like "the NW 1/4," you are just cutting that square into four 160-acre pieces. Focus on land divisions, square footage conversions, or legal description logic.`,
    'legal': `This is a TEXAS LAW question. Texas is a Community Property state, which means the law creates a "shield" around what you and your spouse build together. The secret to a smooth closing is knowing what's inside the shield (50/50) and what stays outside as separate property (Gifts, Inheritance, or Owned Before Marriage).${propertyMetaphor}`,
    'hierarchy': 'This is a TREC/REGULATORY question. Focus on the organizational structure, licensing requirements, or enforcement chain.',
    'keyword': 'This is a TERMINOLOGY question. Focus on the precise definition or key distinction between similar terms.',
    'amortization': `This is an AMORTIZATION question. Focus on how loan payments are divided between principal and interest over time.${amortizationMetaphor}`,
    'rights': `This is a PROPERTY RIGHTS question. Owning land isn't just about the dirt; it's about the rights that come with it. Each "stick" in your bundle represents a power you hold—like the right to exclude others or the right to sell (Disposition). If you lease your property, you're just temporarily handing someone the "Possession" stick!`,
    'fiduciary': `This is an AGENCY/FIDUCIARY question. Focus on OLDCAR duties (Obedience, Loyalty, Disclosure, Confidentiality, Accounting, Reasonable Care) and who owes what to whom.`,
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
        maxOutputTokens: 2048,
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
  const { question, userSelectedAnswer, learnerStyle = 'narrative', displayedLabel, recentMathAnswers } = request;
  
  // Step 1: Analyzer Agent
  const analyzerResult = analyzeSignal(question, userSelectedAnswer);
  console.log(`[ORCHESTRATOR] Analyzer: signal=${analyzerResult.signal}, confidence=${analyzerResult.confidence}`);
  
  // Step 1.5: Anchoring Bias Detection (for math questions)
  let anchoringBiasNudge: string | null = null;
  if (analyzerResult.signal === 'math' || analyzerResult.signal === 'acreage') {
    const biasResult = detectAnchoringBias(recentMathAnswers || [], userSelectedAnswer, question);
    if (biasResult.detected) {
      anchoringBiasNudge = biasResult.nudgeMessage;
      console.log(`[ORCHESTRATOR] Anchoring bias detected: ${biasResult.repeatedValue}`);
    }
  }
  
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
      anchoringBiasNudge,
    };
  }
  
  return {
    response: responderResult.response,
    signal: analyzerResult.signal,
    visualAnchor: analyzerResult.visualAnchor,
    metaphorStyle: responderResult.metaphorStyle,
    anchoringBiasNudge,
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
