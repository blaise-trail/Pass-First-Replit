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

// Texas State Section Mappings
const TEXAS_SECTION_NAMES: Record<string, string> = {
  'I': 'Texas Section 1: Promulgated Contracts',
  'II': 'Texas Section 2: Real Estate Finance',
  'III': 'Texas Section 3: Texas Real Estate Law',
  'IV': 'Texas Section 4: Broker-Lawyer Committee Contracts',
  'V': 'Texas Section 5: Brokerage, Agency & Disclosures',
  'VI': 'Texas Section 6: Property Conditions & Disclosures',
};

// Texas State Subsection Mappings
const TEXAS_SUBSECTION_NAMES: Record<string, string> = {
  'I.A': 'Farm and Ranch Contract',
  'I.B': 'One to Four Family Residential Contract (Resale)',
  'I.C': 'New Home Contract (Incomplete Construction)',
  'I.D': 'Residential Condominium Contract (Resale)',
  'I.E': 'Unimproved Property Contract',
  'I.F': 'Addenda, notices, and other promulgated forms',
  'II.A': 'Types of mortgages and foreclosures',
  'II.B': 'Financing instruments',
  'III.A': 'Texas Real Estate License Act (TRELA)',
  'III.B': 'Texas Real Estate Commission (TREC) Rules',
  'III.C': 'Deceptive Trade Practices Act (DTPA)',
  'III.D': 'Other Texas state statutes',
  'IV.A': 'Addenda to contracts',
  'IV.B': 'Amendments to contracts',
  'IV.C': "Buyer's Temporary Residential Lease",
  'IV.D': "Seller's Temporary Residential Lease",
  'IV.E': 'Residential Lease Application',
  'V.A': 'Representation of clients and customers',
  'V.B': 'Information About Brokerage Services form',
  'V.C': 'Duties of licensees',
  'V.D': 'Disclosures and notices',
  'VI.A': 'Property condition',
  'VI.B': "Seller's Disclosure",
  'VI.C': 'Environmental concerns',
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
  
  // Normalize to uppercase Roman numerals
  section = section.toUpperCase().trim();
  subsection = subsection.toUpperCase().trim();
  
  const displayName = mapSubsectionName(section, subsection, courseType);
  
  return {
    section,
    subsection,
    displayName,
  };
}
