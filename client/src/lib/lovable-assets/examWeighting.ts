/**
 * Exam Weighting Configuration
 * Based on Pearson VUE Real Estate Exam Content Outline
 * 
 * This configuration ensures exams are built according to official specifications,
 * with proper distribution of questions across sections and subsections.
 */

export interface SubsectionWeight {
  code: string; // e.g., "I.A", "II.B"
  name: string;
  scoredItems: number; // Number of scored questions
}

export interface SectionWeight {
  code: string; // e.g., "I", "II"
  name: string;
  totalScored: number; // Total scored questions in this section
  subsections: SubsectionWeight[];
}

export interface ExamStructure {
  sections: SectionWeight[];
  totalScored: number;
  totalPretest: number;
  totalQuestions: number;
}

/**
 * National Salesperson Exam Structure
 * NOTE: Both Salesperson and Broker exams have 85 total questions in the National section,
 * but with different content distributions.
 * Time limit: 150 minutes
 */
export const NATIONAL_SALESPERSON_EXAM_STRUCTURE: ExamStructure = {
  totalScored: 80,
  totalPretest: 5,
  totalQuestions: 85,
  sections: [
    {
      code: "I",
      name: "Real Property Characteristics, Legal Descriptions, and Property Use",
      totalScored: 11,
      subsections: [
        { code: "I.A", name: "Real property vs. personal property", scoredItems: 3 },
        { code: "I.B", name: "Characteristics of real property", scoredItems: 2 },
        { code: "I.C", name: "Legal descriptions", scoredItems: 3 },
        { code: "I.D", name: "Public and private land use controls – encumbrances", scoredItems: 3 },
      ],
    },
    {
      code: "II",
      name: "Forms of Ownership, Transfer, and Recording of Title",
      totalScored: 9,
      subsections: [
        { code: "II.A", name: "Ownership, estates, rights, and interests", scoredItems: 5 },
        { code: "II.B", name: "Deed, title, transfer of title, and recording of title", scoredItems: 4 },
      ],
    },
    {
      code: "III",
      name: "Property Value and Appraisal",
      totalScored: 11,
      subsections: [
        { code: "III.A", name: "Concept of value", scoredItems: 4 },
        { code: "III.B", name: "Appraisal process", scoredItems: 2 },
        { code: "III.C", name: "Methods of estimating value and Broker Price Opinions (BPO)", scoredItems: 5 },
      ],
    },
    {
      code: "IV",
      name: "Real Estate Contracts and Agency",
      totalScored: 16,
      subsections: [
        { code: "IV.A", name: "Types of contracts", scoredItems: 1 },
        { code: "IV.B", name: "Required elements of a valid contract", scoredItems: 3 },
        { code: "IV.C", name: "Contract performance", scoredItems: 3 },
        { code: "IV.D", name: "Sales contract", scoredItems: 2 },
        { code: "IV.E", name: "Types of agency and licensee-client relationships", scoredItems: 2 },
        { code: "IV.F", name: "Creation and termination of agency", scoredItems: 2 },
        { code: "IV.G", name: "Licensee obligations to parties of a transaction", scoredItems: 3 },
      ],
    },
    {
      code: "V",
      name: "Real Estate Practice",
      totalScored: 10,
      subsections: [
        { code: "V.A", name: "Responsibilities of broker", scoredItems: 2 },
        { code: "V.B", name: "Brokerage agreements between the broker and principal", scoredItems: 3 },
        { code: "V.C", name: "Fair Housing", scoredItems: 3 },
        { code: "V.D", name: "Risk management", scoredItems: 2 },
      ],
    },
    {
      code: "VI",
      name: "Property Disclosures and Environmental Issues",
      totalScored: 9,
      subsections: [
        { code: "VI.A", name: "Property conditions and environmental issues", scoredItems: 5 },
        { code: "VI.B", name: "Environmental and property disclosure obligations and liability", scoredItems: 4 },
      ],
    },
    {
      code: "VII",
      name: "Financing and Settlement",
      totalScored: 7,
      subsections: [
        { code: "VII.A", name: "Financing concepts and components", scoredItems: 2 },
        { code: "VII.B", name: "Lender Requirements", scoredItems: 1 },
        { code: "VII.C", name: "Federal Financing Regulations and Regulatory Bodies", scoredItems: 2 },
        { code: "VII.D", name: "Settlement and closing the transaction", scoredItems: 2 },
      ],
    },
    {
      code: "VIII",
      name: "Real Estate Math Calculations",
      totalScored: 7,
      subsections: [
        { code: "VIII.A", name: "Property area calculations", scoredItems: 1 },
        { code: "VIII.B", name: "Property valuation", scoredItems: 1 },
        { code: "VIII.C", name: "Commission/compensation", scoredItems: 1 },
        { code: "VIII.D", name: "Loan financing costs", scoredItems: 1 },
        { code: "VIII.E", name: "Settlement and closing costs", scoredItems: 1 },
        { code: "VIII.F", name: "Investment", scoredItems: 1 },
        { code: "VIII.G", name: "Property management calculations", scoredItems: 1 },
      ],
    },
  ],
};

/**
 * National Broker Exam Structure
 * Time limit: 150 minutes
 */
export const NATIONAL_BROKER_EXAM_STRUCTURE: ExamStructure = {
  totalScored: 80,
  totalPretest: 5,
  totalQuestions: 85,
  sections: [
    {
      code: "I",
      name: "Real Property Characteristics, Legal Descriptions, and Property Use",
      totalScored: 10,
      subsections: [
        { code: "I.A", name: "Real property vs. personal property", scoredItems: 3 },
        { code: "I.B", name: "Characteristics of real property", scoredItems: 2 },
        { code: "I.C", name: "Legal descriptions", scoredItems: 2 },
        { code: "I.D", name: "Public and private land use controls – encumbrances", scoredItems: 3 },
      ],
    },
    {
      code: "II",
      name: "Forms of Ownership, Transfer, and Recording of Title",
      totalScored: 8,
      subsections: [
        { code: "II.A", name: "Ownership, estates, rights, and interests", scoredItems: 4 },
        { code: "II.B", name: "Deed, title, transfer of title, and recording of title", scoredItems: 4 },
      ],
    },
    {
      code: "III",
      name: "Property Value and Appraisal",
      totalScored: 10,
      subsections: [
        { code: "III.A", name: "Concept of value", scoredItems: 3 },
        { code: "III.B", name: "Appraisal process", scoredItems: 3 },
        { code: "III.C", name: "Methods of estimating value and Broker Price Opinions (BPO)", scoredItems: 4 },
      ],
    },
    {
      code: "IV",
      name: "Real Estate Contracts and Agency",
      totalScored: 15,
      subsections: [
        { code: "IV.A", name: "Types of contracts", scoredItems: 2 },
        { code: "IV.B", name: "Required elements of a valid contract", scoredItems: 3 },
        { code: "IV.C", name: "Contract performance", scoredItems: 2 },
        { code: "IV.D", name: "Sales contract", scoredItems: 2 },
        { code: "IV.E", name: "Types of agency and licensee-client relationships", scoredItems: 2 },
        { code: "IV.F", name: "Creation and termination of agency", scoredItems: 2 },
        { code: "IV.G", name: "Licensee obligations to parties of a transaction", scoredItems: 2 },
      ],
    },
    {
      code: "V",
      name: "Real Estate Practice",
      totalScored: 12,
      subsections: [
        { code: "V.A", name: "Responsibilities of broker", scoredItems: 3 },
        { code: "V.B", name: "Brokerage agreements between the broker and principal", scoredItems: 3 },
        { code: "V.C", name: "Fair Housing", scoredItems: 3 },
        { code: "V.D", name: "Risk management", scoredItems: 3 },
      ],
    },
    {
      code: "VI",
      name: "Property Disclosures and Environmental Issues",
      totalScored: 9,
      subsections: [
        { code: "VI.A", name: "Property conditions and environmental issues", scoredItems: 5 },
        { code: "VI.B", name: "Environmental and property disclosure obligations and liability", scoredItems: 4 },
      ],
    },
    {
      code: "VII",
      name: "Financing and Settlement",
      totalScored: 8,
      subsections: [
        { code: "VII.A", name: "Financing concepts and components", scoredItems: 2 },
        { code: "VII.B", name: "Lender Requirements", scoredItems: 2 },
        { code: "VII.C", name: "Federal Financing Regulations and Regulatory Bodies", scoredItems: 2 },
        { code: "VII.D", name: "Settlement and closing the transaction", scoredItems: 2 },
      ],
    },
    {
      code: "VIII",
      name: "Real Estate Math Calculations",
      totalScored: 8,
      subsections: [
        { code: "VIII.A", name: "Property area calculations", scoredItems: 1 },
        { code: "VIII.B", name: "Property valuation", scoredItems: 2 },
        { code: "VIII.C", name: "Commission/compensation", scoredItems: 1 },
        { code: "VIII.D", name: "Loan financing costs", scoredItems: 1 },
        { code: "VIII.E", name: "Settlement and closing costs", scoredItems: 1 },
        { code: "VIII.F", name: "Investment", scoredItems: 1 },
        { code: "VIII.G", name: "Property management calculations", scoredItems: 1 },
      ],
    },
  ],
};

/**
 * Texas State Salesperson Exam Structure
      subsections: [
        { code: "II.A", name: "Ownership, estates, rights, and interests", scoredItems: 5 },
        { code: "II.B", name: "Deed, title, transfer of title, and recording of title", scoredItems: 4 },
      ],
    },
    {
      code: "III",
      name: "Property Value and Appraisal",
      totalScored: 11,
      subsections: [
        { code: "III.A", name: "Concept of value", scoredItems: 4 },
        { code: "III.B", name: "Appraisal process", scoredItems: 2 },
        { code: "III.C", name: "Methods of estimating value and Broker Price Opinions (BPO)", scoredItems: 5 },
      ],
    },
    {
      code: "IV",
      name: "Real Estate Contracts and Agency",
      totalScored: 16,
      subsections: [
        { code: "IV.A", name: "Types of contracts", scoredItems: 1 },
        { code: "IV.B", name: "Required elements of a valid contract", scoredItems: 3 },
        { code: "IV.C", name: "Contract performance", scoredItems: 3 },
        { code: "IV.D", name: "Sales contract", scoredItems: 2 },
        { code: "IV.E", name: "Types of agency and licensee-client relationships", scoredItems: 2 },
        { code: "IV.F", name: "Creation and termination of agency", scoredItems: 2 },
        { code: "IV.G", name: "Licensee obligations to parties of a transaction", scoredItems: 3 },
      ],
    },
    {
      code: "V",
      name: "Real Estate Practice",
      totalScored: 10,
      subsections: [
        { code: "V.A", name: "Responsibilities of broker", scoredItems: 2 },
        { code: "V.B", name: "Brokerage agreements between the broker and principal", scoredItems: 3 },
        { code: "V.C", name: "Fair Housing", scoredItems: 3 },
        { code: "V.D", name: "Risk management", scoredItems: 2 },
      ],
    },
    {
      code: "VI",
      name: "Property Disclosures and Environmental Issues",
      totalScored: 9,
      subsections: [
        { code: "VI.A", name: "Property conditions and environmental issues", scoredItems: 5 },
        { code: "VI.B", name: "Environmental and property disclosure obligations and liability", scoredItems: 4 },
      ],
    },
    {
      code: "VII",
      name: "Financing and Settlement",
      totalScored: 7,
      subsections: [
        { code: "VII.A", name: "Financing concepts and components", scoredItems: 2 },
        { code: "VII.B", name: "Lender Requirements", scoredItems: 1 },
        { code: "VII.C", name: "Federal Financing Regulations and Regulatory Bodies", scoredItems: 2 },
        { code: "VII.D", name: "Settlement and closing the transaction", scoredItems: 2 },
      ],
    },
    {
      code: "VIII",
      name: "Real Estate Math Calculations",
      totalScored: 7,
      subsections: [
        { code: "VIII.A", name: "Property area calculations", scoredItems: 1 },
        { code: "VIII.B", name: "Property valuation", scoredItems: 1 },
        { code: "VIII.C", name: "Commission/compensation", scoredItems: 1 },
        { code: "VIII.D", name: "Loan financing costs", scoredItems: 1 },
        { code: "VIII.E", name: "Settlement and closing costs", scoredItems: 1 },
        { code: "VIII.F", name: "Investment", scoredItems: 1 },
        { code: "VIII.G", name: "Property management calculations", scoredItems: 1 },
      ],
    },
  ],
};

/**
 * Texas State Salesperson Exam Structure
 * Effective Date: January 1, 2026
 * 30 scored + pretest = 40 total questions
 * Time limit: 90 minutes
 * Passing score: 70%
 */
export const STATE_SALESPERSON_EXAM_STRUCTURE: ExamStructure = {
  totalScored: 30,
  totalPretest: 10,
  totalQuestions: 40,
  sections: [
    {
      code: "I",
      name: "Promulgated Contracts",
      totalScored: 6,
      subsections: [
        { code: "I.A", name: "Farm and Ranch Contract", scoredItems: 1 },
        { code: "I.B", name: "One to Four Family Residential Contract (Resale)", scoredItems: 1 },
        { code: "I.C", name: "New Home Contract (Incomplete Construction)", scoredItems: 1 },
        { code: "I.D", name: "Residential Condominium Contract (Resale)", scoredItems: 1 },
        { code: "I.E", name: "Unimproved Property Contract", scoredItems: 1 },
        { code: "I.F", name: "Addenda, notices, and other promulgated forms", scoredItems: 1 },
      ],
    },
    {
      code: "II",
      name: "Real Estate Finance",
      totalScored: 3,
      subsections: [
        { code: "II.A", name: "Types of mortgages and foreclosures", scoredItems: 2 },
        { code: "II.B", name: "Financing instruments", scoredItems: 1 },
      ],
    },
    {
      code: "III",
      name: "Texas Real Estate Law",
      totalScored: 8,
      subsections: [
        { code: "III.A", name: "Texas Real Estate License Act (TRELA)", scoredItems: 3 },
        { code: "III.B", name: "Texas Real Estate Commission (TREC) Rules", scoredItems: 3 },
        { code: "III.C", name: "Deceptive Trade Practices Act (DTPA)", scoredItems: 1 },
        { code: "III.D", name: "Other Texas state statutes", scoredItems: 1 },
      ],
    },
    {
      code: "IV",
      name: "Broker-Lawyer Committee Contracts",
      totalScored: 5,
      subsections: [
        { code: "IV.A", name: "Addenda to contracts", scoredItems: 1 },
        { code: "IV.B", name: "Amendments to contracts", scoredItems: 1 },
        { code: "IV.C", name: "Buyer's Temporary Residential Lease", scoredItems: 1 },
        { code: "IV.D", name: "Seller's Temporary Residential Lease", scoredItems: 1 },
        { code: "IV.E", name: "Residential Lease Application", scoredItems: 1 },
      ],
    },
    {
      code: "V",
      name: "Brokerage, Agency, and Disclosures",
      totalScored: 5,
      subsections: [
        { code: "V.A", name: "Representation of clients and customers", scoredItems: 2 },
        { code: "V.B", name: "Information About Brokerage Services form", scoredItems: 1 },
        { code: "V.C", name: "Duties of licensees", scoredItems: 1 },
        { code: "V.D", name: "Disclosures and notices", scoredItems: 1 },
      ],
    },
    {
      code: "VI",
      name: "Property Conditions and Disclosures",
      totalScored: 3,
      subsections: [
        { code: "VI.A", name: "Property condition", scoredItems: 1 },
        { code: "VI.B", name: "Seller's Disclosure", scoredItems: 1 },
        { code: "VI.C", name: "Environmental concerns", scoredItems: 1 },
      ],
    },
  ],
};

/**
 * Texas State Broker Exam Structure
 * 50 scored + pretest = 60 total questions
 * Time limit: 90 minutes
 * Passing score: 75%
 * 
 * NOTE: Broker exam includes significantly more content on:
 * - Brokerage operations and management
 * - Supervision responsibilities
 * - Complex business scenarios
 * - Advanced agency topics
 */
export const STATE_BROKER_EXAM_STRUCTURE: ExamStructure = {
  totalScored: 50,
  totalPretest: 10,
  totalQuestions: 60,
  sections: [
    {
      code: "I",
      name: "Brokerage Operations",
      totalScored: 5,
      subsections: [
        { code: "I.A", name: "Operating a brokerage", scoredItems: 3 },
        { code: "I.B", name: "Broker responsibilities", scoredItems: 2 },
      ],
    },
    {
      code: "II",
      name: "Agency and Representation",
      totalScored: 10,
      subsections: [
        { code: "II.A", name: "Agency relationships", scoredItems: 4 },
        { code: "II.B", name: "Intermediary brokerage", scoredItems: 3 },
        { code: "II.C", name: "Disclosures", scoredItems: 3 },
      ],
    },
    {
      code: "III",
      name: "Real Estate Contracts",
      totalScored: 13,
      subsections: [
        { code: "III.A", name: "Purchase agreements", scoredItems: 5 },
        { code: "III.B", name: "Listing agreements", scoredItems: 3 },
        { code: "III.C", name: "Leases and property management", scoredItems: 3 },
        { code: "III.D", name: "Contract provisions and addenda", scoredItems: 2 },
      ],
    },
    {
      code: "IV",
      name: "Property Management",
      totalScored: 10,
      subsections: [
        { code: "IV.A", name: "Management agreements and responsibilities", scoredItems: 4 },
        { code: "IV.B", name: "Tenant relations", scoredItems: 3 },
        { code: "IV.C", name: "Financial management", scoredItems: 3 },
      ],
    },
    {
      code: "V",
      name: "Ethics and Fair Housing",
      totalScored: 7,
      subsections: [
        { code: "V.A", name: "Code of Ethics", scoredItems: 3 },
        { code: "V.B", name: "Fair Housing Laws", scoredItems: 2 },
        { code: "V.C", name: "Americans with Disabilities Act", scoredItems: 2 },
      ],
    },
    {
      code: "VI",
      name: "Property Conditions and Disclosures",
      totalScored: 5,
      subsections: [
        { code: "VI.A", name: "Property condition disclosures", scoredItems: 3 },
        { code: "VI.B", name: "Environmental issues", scoredItems: 2 },
      ],
    },
    {
      code: "VII",
      name: "Texas Real Estate Law (Broker Content)",
      totalScored: 5,
      subsections: [
        { code: "VII.A", name: "TRELA and TREC Rules (advanced broker topics)", scoredItems: 3 },
        { code: "VII.B", name: "Texas state statutes affecting brokers", scoredItems: 2 },
      ],
    },
  ],
};

/**
 * Get the appropriate exam structure based on exam type and section
 */
export function getExamStructure(
  examType: 'salesperson' | 'broker',
  section: 'national' | 'state'
): ExamStructure {
  if (section === 'national') {
    return examType === 'salesperson' 
      ? NATIONAL_SALESPERSON_EXAM_STRUCTURE 
      : NATIONAL_BROKER_EXAM_STRUCTURE;
  } else {
    return examType === 'salesperson' 
      ? STATE_SALESPERSON_EXAM_STRUCTURE 
      : STATE_BROKER_EXAM_STRUCTURE;
  }
}

/**
 * Build a weighted question distribution for an exam
 * Returns the number of questions needed from each subsection
 */
export function buildWeightedDistribution(structure: ExamStructure): Map<string, number> {
  const distribution = new Map<string, number>();
  
  for (const section of structure.sections) {
    for (const subsection of section.subsections) {
      distribution.set(subsection.code, subsection.scoredItems);
    }
  }
  
  return distribution;
}

export interface ValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
}

/**
 * Validate that the question database has sufficient questions with proper labels
 */
export async function validateQuestionAvailability(
  supabase: any,
  examType: 'salesperson' | 'broker',
  section: 'national' | 'state'
): Promise<ValidationResult> {
  const structure = getExamStructure(examType, section);
  const distribution = buildWeightedDistribution(structure);
  
  const errors: string[] = [];
  const warnings: string[] = [];
  
  // First check if this section has any questions at all (e.g. state questions not imported yet)
  const { count: sectionTotal, error: sectionError } = await supabase
    .from('questions')
    .select('*', { count: 'exact', head: true })
    .eq('section', section);

  if (sectionError) {
    errors.push(`Database error checking ${section} section: ${sectionError.message}`);
    return { isValid: false, errors, warnings };
  }

  if (!sectionTotal || sectionTotal === 0) {
    errors.push(
      `No questions found for the ${section.toUpperCase()} section. Import questions for this section before running validation.`,
    );
    return { isValid: false, errors, warnings };
  }
  
  // Check each subsection has enough questions
  for (const [subsectionCode, requiredCount] of distribution.entries()) {
    const { count, error } = await supabase
      .from('questions')
      .select('*', { count: 'exact', head: true })
      .eq('section', section)
      .eq('pearson_section', subsectionCode);
    
    if (error) {
      errors.push(`Database error checking ${subsectionCode}: ${error.message}`);
      continue;
    }
    
    if (count === null || count < requiredCount) {
      errors.push(
        `Insufficient questions for ${subsectionCode}: need ${requiredCount}, found ${count || 0}`
      );
    } else if (count < requiredCount * 1.5) {
      warnings.push(
        `Low question pool for ${subsectionCode}: ${count} available, ${requiredCount} needed per exam`
      );
    }
  }
  
  // Check pretest questions availability
  const { count: pretestCount } = await supabase
    .from('questions')
    .select('*', { count: 'exact', head: true })
    .eq('section', section);
  
  if (pretestCount === null || pretestCount < structure.totalPretest) {
    warnings.push(
      `Low pretest question pool: ${pretestCount || 0} available, ${structure.totalPretest} needed`
    );
  }
  
  return {
    isValid: errors.length === 0,
    errors,
    warnings,
  };
}
