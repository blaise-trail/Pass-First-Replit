/**
 * Pearson VUE Real Estate Exam Outline Mapping
 * Maps section/subsection codes to official names and handles course-specific content
 */

export interface SectionMapping {
  displayName: string;
  category: string;
}

export interface SubsectionMapping {
  displayName: string;
}

// National Section Mappings
const NATIONAL_SECTION_NAMES: Record<string, string> = {
  'I': 'National Section 1: Real Property Characteristics',
  'II': 'National Section 2: Forms of Ownership & Transfer',
  'III': 'National Section 3: Property Value & Appraisal',
  'IV': 'National Section 4: Real Estate Contracts & Agency',
  'V': 'National Section 5: Real Estate Practice',
  'VI': 'National Section 6: Property Disclosures & Environment',
  'VII': 'National Section 7: Financing & Settlement',
  'VIII': 'National Section 8: Real Estate Math',
};

// National Subsection Mappings
const NATIONAL_SUBSECTION_NAMES: Record<string, string> = {
  'I.A': 'Real property vs. personal property',
  'I.B': 'Characteristics of real property',
  'I.C': 'Legal descriptions',
  'I.D': 'Public and private land use controls',
  'II.A': 'Ownership, estates, rights, and interests',
  'II.B': 'Deed, title, transfer of title, and recording',
  'III.A': 'Concept of value',
  'III.B': 'Appraisal process',
  'III.C': 'Methods of estimating value and BPO',
  'IV.A': 'Types of contracts',
  'IV.B': 'Required elements of a valid contract',
  'IV.C': 'Contract performance',
  'IV.D': 'Sales contract',
  'IV.E': 'Types of agency and licensee-client relationships',
  'IV.F': 'Creation and termination of agency',
  'IV.G': 'Licensee obligations to parties of a transaction',
  'V.A': 'Responsibilities of broker',
  'V.B': 'Brokerage agreements between broker and principal',
  'V.C': 'Fair Housing',
  'V.D': 'Risk Management',
  'VI.A': 'Property conditions and environmental issues',
  'VI.B': 'Environmental and property disclosure obligations',
  'VII.A': 'Financing concepts and components',
  'VII.B': 'Lender Requirements',
  'VII.C': 'Federal Financing Regulations',
  'VII.D': 'Settlement and closing the transaction',
  'VIII.A': 'Property area calculations',
  'VIII.B': 'Property valuation',
  'VIII.C': 'Commission/compensation',
  'VIII.D': 'Loan financing costs',
  'VIII.E': 'Settlement and closing costs',
  'VIII.F': 'Investment',
  'VIII.G': 'Property management calculations',
};

// Texas State Section Mappings (I-VII, NO Section VIII)
const TEXAS_SECTION_NAMES: Record<string, string> = {
  'I': 'Commission Duties and Powers',
  'II': 'Licensing',
  'III': 'Standards of Conduct',
  'IV': 'Agency and Brokerage',
  'V': 'Contracts',
  'VI': 'Special Topics',
  'VII': 'Case Studies',
};

// Texas State Subsection Mappings
const TEXAS_SUBSECTION_NAMES: Record<string, string> = {
  'I.A': 'Commission authority and jurisdiction',
  'I.B': 'Commission duties and powers',
  'I.C': 'Enforcement and disciplinary procedures',
  'II.A': 'Broker licensing requirements',
  'II.B': 'Salesperson licensing requirements',
  'II.C': 'License renewal and maintenance',
  'III.A': 'Texas Real Estate License Act (TRELA) standards',
  'III.B': 'Texas Real Estate Commission (TREC) Rules',
  'III.C': 'Fair Housing and discrimination',
  'III.D': 'Deceptive Trade Practices Act (DTPA)',
  'IV.A': 'Agency relationships and duties',
  'IV.B': 'Brokerage agreements',
  'IV.C': 'Representation and disclosure',
  'IV.D': 'Broker-agent relationships',
  'V.A': 'Promulgated contracts overview',
  'V.B': 'Residential purchase contracts',
  'V.C': 'Contract addenda and amendments',
  'VI.A': 'Property management',
  'VI.B': 'Foreclosure procedures',
  'VI.C': 'Environmental and property disclosure',
  'VI.D': 'Commercial real estate considerations',
  'VII.A': 'Broker case studies (narrative scenarios)',
  'VII.B': 'Broker case studies (contract analysis)',
};

/**
 * Map section code to official display name
 * Example: 'V' -> 'National Section 5: Real Estate Practice'
 */
export function mapSectionName(section: string, courseType: string): string {
  const isTexas = courseType === 'state' || courseType === 'texas';
  const sectionMap = isTexas ? TEXAS_SECTION_NAMES : NATIONAL_SECTION_NAMES;
  
  // Handle both 'V' and 'V.D' format
  const baseSectionCode = section ? section.split('.')[0] : '';
  return sectionMap[baseSectionCode] || section;
}

/**
 * Map section.subsection code to official display name
 * Example: 'V.D' -> 'Risk Management'
 */
export function mapSubsectionName(section: string, subsection: string, courseType: string): string {
  const isTexas = courseType === 'state' || courseType === 'texas';
  const subsectionMap = isTexas ? TEXAS_SUBSECTION_NAMES : NATIONAL_SUBSECTION_NAMES;
  
  const fullCode = subsection ? `${section}.${subsection}` : section;
  return subsectionMap[fullCode] || subsection || section;
}

/**
 * Normalize section/subsection values from import data
 * Handles different input formats and maps to official Pearson VUE outline
 */
export function normalizeSectionData(
  sectionInput: string,
  subsectionInput: string,
  courseType: string
): { section: string; subsection: string; displayName: string } {
  const isTexas = courseType === 'state' || courseType === 'texas';
  
  // Parse input - may come as "V" or "V.D"
  let section = sectionInput || '';
  let subsection = subsectionInput || '';
  
  // If section contains a dot, split it
  if (section.includes('.')) {
    const parts = section.split('.');
    section = parts[0];
    if (!subsection) {
      subsection = parts[1];
    }
  }
  
  // Normalize: only uppercase Roman numerals, keep "state"/"STATE" as-is for Texas questions
  // For Texas course_type, "state" is the actual section name (not a placeholder)
  if (isTexas && section.toLowerCase() === 'state') {
    section = 'state'; // Keep lowercase for Texas "state" questions
  } else {
    section = section.toUpperCase().trim();
  }
  subsection = subsection.toUpperCase().trim();
  
  const displayName = mapSubsectionName(section, subsection, courseType);
  
  return {
    section,
    subsection,
    displayName,
  };
}
