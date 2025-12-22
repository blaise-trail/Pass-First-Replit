/**
 * Admin utilities for question validation and smart tagging
 */

import { normalizeSectionData } from './pearson-vue-mapping';

const TOPIC_NORMALIZATION: Record<string, string> = {
  'contracts': 'National Contracts',
  'contract': 'National Contracts',
  'ownership': 'Ownership',
  'estates': 'Ownership',
  'finance': 'Finance',
  'financing': 'Finance',
  'agency': 'Agency',
  'land_use': 'Land Use',
  'valuation': 'Valuation',
};

export interface ValidationError {
  field: string;
  message: string;
}

export interface ValidatedQuestion {
  id: string;
  question_text: string;
  option_a: string;
  option_b: string;
  option_c: string;
  option_d: string;
  correct_answer: string;
  explanation: string;
  topic: string;
  subtopic?: string;
  difficulty?: string;
  cognitive_level?: string;
  section?: string;
  subsection?: string;
  reference?: string;
  course_type?: string;
  isValid: boolean;
  errors: ValidationError[];
}

/**
 * Validate a single question for required fields
 */
export function validateQuestion(question: any, rowIndex: number): ValidatedQuestion {
  const errors: ValidationError[] = [];

  // Check mandatory fields
  if (!question.id || typeof question.id !== 'string') {
    errors.push({ field: 'id', message: 'Missing or invalid id' });
  }
  if (!question.question_text || typeof question.question_text !== 'string') {
    errors.push({ field: 'question_text', message: 'Missing or invalid question_text' });
  }
  
  // Normalize correct_answer to lowercase for validation (case-insensitive)
  const normalizedAnswer = question.correct_answer ? String(question.correct_answer).toLowerCase() : '';
  if (!normalizedAnswer || !['a', 'b', 'c', 'd'].includes(normalizedAnswer)) {
    errors.push({ field: 'correct_answer', message: 'Missing or invalid correct_answer (must be a, b, c, or d)' });
  }
  
  if (!question.explanation || typeof question.explanation !== 'string') {
    errors.push({ field: 'explanation', message: 'Missing or invalid explanation' });
  }
  if (!question.topic || typeof question.topic !== 'string') {
    errors.push({ field: 'topic', message: 'Missing or invalid topic' });
  }

  // Validate options exist
  if (!question.option_a || !question.option_b || !question.option_c || !question.option_d) {
    errors.push({ field: 'options', message: 'Missing one or more options (a, b, c, d)' });
  }

  // Normalize section/subsection using Pearson VUE mapping
  const courseType = question.course_type || 'national';
  const { section: normalizedSection, subsection: normalizedSubsection } = normalizeSectionData(
    question.section || '',
    question.subsection || '',
    courseType
  );

  return {
    id: question.id || '',
    question_text: question.question_text || '',
    option_a: question.option_a || '',
    option_b: question.option_b || '',
    option_c: question.option_c || '',
    option_d: question.option_d || '',
    correct_answer: normalizedAnswer, // Store normalized (lowercase) answer
    explanation: question.explanation || '',
    topic: normalizeTopic(question.topic || ''),
    subtopic: question.subtopic || '',
    difficulty: question.difficulty || 'medium',
    cognitive_level: question.cognitive_level || 'knowledge',
    section: normalizedSection,
    subsection: normalizedSubsection,
    reference: question.reference || '',
    course_type: courseType,
    isValid: errors.length === 0,
    errors,
  };
}

/**
 * Normalize topic name to match Heat Map categories
 */
export function normalizeTopic(topic: string): string {
  const normalized = topic.toLowerCase().trim();
  return TOPIC_NORMALIZATION[normalized] || topic;
}

/**
 * Detect if question involves math (contains $, %, or calculation words)
 */
export function detectMathInvolved(question: any): boolean {
  const text = [
    question.question_text || '',
    question.option_a || '',
    question.option_b || '',
    question.option_c || '',
    question.option_d || '',
    question.explanation || '',
  ].join(' ');

  const hasMathSymbols = /[\$%]|[\d,]+/.test(text);
  const hasCalcWords = /calculation|calculate|computed|divide|multiply|percentage|interest|loan|payment|commission|profit|loss|cost|price|amount|total|tax|fee/.test(text.toLowerCase());

  return hasMathSymbols || hasCalcWords;
}

/**
 * Validate and transform a batch of questions
 */
export function validateQuestionBatch(questions: any[]): {
  validatedRows: ValidatedQuestion[];
  validCount: number;
  invalidCount: number;
} {
  const validatedRows = questions.map((q, idx) => validateQuestion(q, idx));

  return {
    validatedRows,
    validCount: validatedRows.filter((r) => r.isValid).length,
    invalidCount: validatedRows.filter((r) => !r.isValid).length,
  };
}
