import { ModelAdapter, ModelResponse } from "./model-adapter";

const MOCK_EXTRACTION: Record<string, object> = {
  passport: {
    doc_type: "passport",
    classification_confidence: 0.96,
    raw_text: "COMMONWEALTH OF AUSTRALIA\nPASSPORT\nSurname: SHARMA\nGiven names: PRIYA ANANYA\nNationality: AUSTRALIAN\nDate of birth: 15 MAR 1992\nSex: F\nPlace of birth: MUMBAI, INDIA\nDate of issue: 22 JUN 2021\nDate of expiry: 22 JUN 2031\nPassport No: PA1234567",
    language: "en",
    fields: [
      { name: "full_name", value: "Priya Ananya Sharma", confidence: 0.98 },
      { name: "date_of_birth", value: "1992-03-15", confidence: 0.97 },
      { name: "nationality", value: "Australian", confidence: 0.99 },
      { name: "passport_number", value: "PA1234567", confidence: 0.99 },
      { name: "issue_date", value: "2021-06-22", confidence: 0.95 },
      { name: "expiry_date", value: "2031-06-22", confidence: 0.95 },
      { name: "place_of_birth", value: "Mumbai, India", confidence: 0.94 },
      { name: "gender", value: "Female", confidence: 0.99 },
    ],
  },
  default: {
    doc_type: "other",
    classification_confidence: 0.5,
    raw_text: "Document text extracted by mock adapter",
    language: "en",
    fields: [
      { name: "detected_text", value: "Sample extracted text", confidence: 0.6 },
    ],
  },
};

const MOCK_NORMALIZATION = {
  entities: [
    {
      type: "person",
      canonical: "Priya Ananya Sharma",
      variants: ["Priya Sharma", "P. A. Sharma", "SHARMA, PRIYA ANANYA"],
      sources: [{ doc_id: "mock-passport", page: 1 }, { doc_id: "mock-licence", page: 1 }],
      date_from: null,
      date_to: null,
    },
    {
      type: "address",
      canonical: "42 Smith Street, Melbourne VIC 3000",
      variants: ["42 Smith St, Melbourne VIC 3000", "42 Smith Street, Melbourne, Victoria 3000"],
      sources: [{ doc_id: "mock-licence", page: 1 }, { doc_id: "mock-payslip-1", page: 1 }],
      date_from: "2020-01-15",
      date_to: null,
    },
    {
      type: "address",
      canonical: "15 Queen Road, Sydney NSW 2000",
      variants: ["15 Queen Rd, Sydney NSW 2000"],
      sources: [{ doc_id: "mock-employment-letter", page: 1 }],
      date_from: "2017-06-01",
      date_to: "2019-12-31",
    },
    {
      type: "employer",
      canonical: "TechCorp Australia Pty Ltd",
      variants: ["TechCorp Australia", "TECHCORP AUSTRALIA PTY LTD"],
      sources: [{ doc_id: "mock-employment-letter", page: 1 }, { doc_id: "mock-payslip-1", page: 1 }],
      date_from: "2020-01-15",
      date_to: null,
    },
    {
      type: "employer",
      canonical: "DataSoft Solutions",
      variants: ["DataSoft Solutions Pty Ltd"],
      sources: [{ doc_id: "mock-employment-letter", page: 1 }],
      date_from: "2017-06-01",
      date_to: "2019-02-28",
    },
    {
      type: "education",
      canonical: "Bachelor of Computer Science \u2014 University of Melbourne",
      variants: ["B.CompSci, University of Melbourne"],
      sources: [{ doc_id: "mock-degree", page: 1 }],
      date_from: "2010-03-01",
      date_to: "2013-12-15",
    },
  ],
};

const MOCK_CONSISTENCY = {
  findings: [
    {
      type: "contradiction",
      severity: "critical",
      title: "Address mismatch between driver licence and employment letter",
      description: "The address on the driver licence (42 Smith Street, Melbourne VIC 3000) does not match the address on the employment letter (15 Queen Road, Sydney NSW 2000). The employment letter covers a period ending December 2019, while the licence was issued in 2020, suggesting a possible move. However, the applicant has not provided evidence of Sydney residence.",
      reasoning: "Document: Driver Licence (page 1) shows address as '42 Smith Street, Melbourne VIC 3000'. Document: Employment Letter (page 1) shows employee address as '15 Queen Road, Sydney NSW 2000' for the period June 2017 to February 2019. These are different cities (Melbourne vs Sydney). The licence issue date of January 2020 is after the employment letter period ended, suggesting a relocation, but no rental agreement or utility bill confirms Sydney residence during 2017-2019.",
      sources: [{ doc_id: "mock-licence", page: 1 }, { doc_id: "mock-employment-letter", page: 1 }],
      confidence: 0.92,
    },
    {
      type: "gap",
      severity: "warning",
      title: "Employment gap: March 2019 to November 2019",
      description: "There is an 8-month gap between the end of employment at DataSoft Solutions (February 2019) and the claimed start at TechCorp Australia. No payslips, employment letters, or other documents cover this period.",
      reasoning: "Employment letter states DataSoft Solutions employment ended February 2019. Payslips from TechCorp Australia begin from November 2019. No evidence covers the period March 2019 to October 2019 \u2014 an 8-month gap in the employment timeline.",
      sources: [{ doc_id: "mock-employment-letter", page: 1 }, { doc_id: "mock-payslip-1", page: 1 }],
      confidence: 0.88,
    },
    {
      type: "unsupported",
      severity: "warning",
      title: "Payslips cover only 18 of claimed 36 months of employment",
      description: "The applicant claims 3+ years of skilled employment, but payslip evidence only covers 18 months. Additional payslips or employment verification is needed for the remaining period.",
      reasoning: "Workflow requires 36 months of employment evidence. Available payslips from TechCorp cover November 2019 to present (approximately 18 months of evidence provided). The remaining 18 months are not supported by payslip evidence.",
      sources: [{ doc_id: "mock-payslip-1", page: 1 }, { doc_id: "mock-payslip-2", page: 1 }],
      confidence: 0.85,
    },
    {
      type: "missing",
      severity: "warning",
      title: "No English language test results provided",
      description: "The AU Skilled Worker workflow requires English language test results (e.g., IELTS, PTE). No such document has been uploaded.",
      reasoning: "Workflow requirement 'English language test results' is marked as required. No documents of type 'language_test' have been uploaded for this case.",
      sources: [],
      confidence: 0.99,
    },
    {
      type: "ambiguous",
      severity: "info",
      title: "Name appears in multiple formats across documents",
      description: "The applicant's name appears as 'Priya Ananya Sharma' (passport), 'Priya Sharma' (payslips), and 'P. A. Sharma' (employment letter). These likely refer to the same person but officer should confirm.",
      reasoning: "Passport (page 1): 'Priya Ananya Sharma'. Payslip (page 1): 'Priya Sharma'. Employment letter (page 1): 'P. A. Sharma'. All documents share the surname 'Sharma' and first name initial 'P'. Middle name 'Ananya' matches initial 'A'. High confidence these are the same person.",
      sources: [{ doc_id: "mock-passport", page: 1 }, { doc_id: "mock-payslip-1", page: 1 }, { doc_id: "mock-employment-letter", page: 1 }],
      confidence: 0.95,
    },
  ],
  follow_ups: [
    {
      type: "document",
      description: "Please provide evidence covering the employment period March 2019 to October 2019 (e.g., employment letter, payslips, or statutory declaration explaining the gap).",
      suggested_doc_types: ["employment_letter", "payslip"],
      priority: "high",
    },
    {
      type: "document",
      description: "Please provide English language test results (IELTS, PTE Academic, or equivalent).",
      suggested_doc_types: ["language_test"],
      priority: "high",
    },
    {
      type: "document",
      description: "Please provide rental agreement or utility bills confirming Sydney residence during 2017-2019 period.",
      suggested_doc_types: ["lease", "utility_bill"],
      priority: "medium",
    },
    {
      type: "document",
      description: "Please provide additional payslips to cover the full 36-month employment claim.",
      suggested_doc_types: ["payslip"],
      priority: "medium",
    },
  ],
  completeness_score: 0.68,
};

export class MockAdapter implements ModelAdapter {
  readonly modelName = "mock-gemma4-e4b";

  async extractFromImage(_imageBase64: string, _prompt: string): Promise<ModelResponse> {
    void _imageBase64;
    void _prompt;
    // Simulate processing delay
    await new Promise((resolve) => setTimeout(resolve, 500));

    // Return a random document type extraction for variety
    const types = Object.keys(MOCK_EXTRACTION).filter((k) => k !== "default");
    const randomType = types[Math.floor(Math.random() * types.length)] || "default";
    const result = MOCK_EXTRACTION[randomType] ?? MOCK_EXTRACTION.default;

    return {
      text: JSON.stringify(result),
      tokensUsed: 250,
    };
  }

  async analyze(prompt: string): Promise<ModelResponse> {
    await new Promise((resolve) => setTimeout(resolve, 300));

    // Determine which stage based on prompt content
    if (prompt.includes("normalize") || prompt.includes("Normalize")) {
      return {
        text: JSON.stringify(MOCK_NORMALIZATION),
        tokensUsed: 500,
      };
    }

    return {
      text: JSON.stringify(MOCK_CONSISTENCY),
      tokensUsed: 1200,
    };
  }

  async isAvailable(): Promise<boolean> {
    return true;
  }
}
