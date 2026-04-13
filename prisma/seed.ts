import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding database...");

  // --- Workflow Templates ---

  const auTemplate = await prisma.workflowTemplate.create({
    data: {
      name: "AU Skilled Worker Visa (Subclass 189-style)",
      jurisdiction: "Australia",
      description: "Sample workflow inspired by Australian skilled independent visa requirements. For demonstration purposes only \u2014 not legal guidance.",
      version: 1,
      requirements: {
        create: [
          {
            category: "identity",
            label: "Identity verification (passport)",
            required: true,
            evidenceTypes: ["passport"],
            claimType: "identity",
            sortOrder: 1,
          },
          {
            category: "identity",
            label: "Photo identification (driver licence or national ID)",
            required: true,
            evidenceTypes: ["licence"],
            claimType: "identity",
            sortOrder: 2,
          },
          {
            category: "skills",
            label: "Skills assessment certificate",
            required: true,
            evidenceTypes: ["skills_assessment"],
            claimType: "other",
            sortOrder: 3,
          },
          {
            category: "employment",
            label: "Employment history (minimum 3 years)",
            required: true,
            evidenceTypes: ["employment_letter", "resume"],
            claimType: "employment_history",
            dateCoverageMonths: 36,
            sortOrder: 4,
          },
          {
            category: "employment",
            label: "Payslips covering employment claims",
            required: true,
            evidenceTypes: ["payslip"],
            claimType: "income",
            dateCoverageMonths: 36,
            sortOrder: 5,
          },
          {
            category: "language",
            label: "English language test results (IELTS/PTE)",
            required: true,
            evidenceTypes: ["language_test"],
            claimType: "language_proficiency",
            sortOrder: 6,
          },
          {
            category: "education",
            label: "Education certificates and transcripts",
            required: true,
            evidenceTypes: ["education_cert"],
            claimType: "education",
            sortOrder: 7,
          },
          {
            category: "residence",
            label: "Australian residence history",
            required: false,
            evidenceTypes: ["lease", "utility_bill", "bank_statement"],
            claimType: "address_history",
            sortOrder: 8,
          },
          {
            category: "health",
            label: "Health insurance evidence",
            required: false,
            evidenceTypes: ["health_insurance"],
            claimType: "other",
            sortOrder: 9,
          },
          {
            category: "character",
            label: "Police clearance certificates",
            required: false,
            evidenceTypes: ["police_clearance"],
            claimType: "other",
            sortOrder: 10,
          },
        ],
      },
    },
  });

  const usTemplate = await prisma.workflowTemplate.create({
    data: {
      name: "US Employment Visa (H-1B-style)",
      jurisdiction: "United States",
      description: "Sample workflow inspired by US H-1B specialty occupation visa requirements. For demonstration purposes only \u2014 not legal guidance.",
      version: 1,
      requirements: {
        create: [
          {
            category: "identity",
            label: "Valid passport",
            required: true,
            evidenceTypes: ["passport"],
            claimType: "identity",
            sortOrder: 1,
          },
          {
            category: "employment",
            label: "Job offer or employer petition letter",
            required: true,
            evidenceTypes: ["employment_letter"],
            claimType: "employment_history",
            sortOrder: 2,
          },
          {
            category: "education",
            label: "Bachelor's degree or equivalent",
            required: true,
            evidenceTypes: ["education_cert"],
            claimType: "education",
            sortOrder: 3,
          },
          {
            category: "employment",
            label: "Specialty occupation evidence",
            required: true,
            evidenceTypes: ["employment_letter", "resume"],
            claimType: "employment_history",
            sortOrder: 4,
          },
          {
            category: "employment",
            label: "Resume / CV",
            required: true,
            evidenceTypes: ["resume"],
            claimType: "employment_history",
            sortOrder: 5,
          },
          {
            category: "employment",
            label: "Employment verification letters",
            required: true,
            evidenceTypes: ["employment_letter"],
            claimType: "employment_history",
            sortOrder: 6,
          },
          {
            category: "income",
            label: "Pay stubs / W-2 forms",
            required: true,
            evidenceTypes: ["payslip", "tax_return"],
            claimType: "income",
            sortOrder: 7,
          },
          {
            category: "employment",
            label: "Prevailing wage determination",
            required: true,
            evidenceTypes: ["employment_letter", "other"],
            claimType: "income",
            sortOrder: 8,
          },
          {
            category: "professional",
            label: "Professional licenses or certifications",
            required: false,
            evidenceTypes: ["skills_assessment", "other"],
            claimType: "other",
            sortOrder: 9,
          },
          {
            category: "income",
            label: "Tax returns (2 years)",
            required: false,
            evidenceTypes: ["tax_return"],
            claimType: "income",
            dateCoverageMonths: 24,
            sortOrder: 10,
          },
        ],
      },
    },
  });

  // --- Demo Case A: Priya Sharma (AU) ---

  const caseA = await prisma.case.create({
    data: {
      templateId: auTemplate.id,
      applicantName: "Priya Ananya Sharma",
      applicantDob: new Date("1992-03-15"),
      applicantEmail: "priya.sharma@email.com",
      applicantPhone: "+61 412 345 678",
      status: "reviewed",
      completenessScore: 0.68,
      flagCount: 3,
      officerNotes: null,
      disposition: null,
    },
  });

  await prisma.applicantClaim.createMany({
    data: [
      { caseId: caseA.id, claimType: "identity", description: "Australian citizen, born in India" },
      { caseId: caseA.id, claimType: "employment_history", description: "3+ years skilled employment in IT", dateFrom: new Date("2017-06-01"), dateTo: new Date("2024-01-01") },
      { caseId: caseA.id, claimType: "education", description: "Bachelor of Computer Science, University of Melbourne", dateFrom: new Date("2010-03-01"), dateTo: new Date("2013-12-15") },
      { caseId: caseA.id, claimType: "address_history", description: "Melbourne VIC since January 2020", dateFrom: new Date("2020-01-15") },
    ],
  });

  const docPassport = await prisma.document.create({
    data: {
      caseId: caseA.id, filename: "passport_sharma.pdf", mimeType: "application/pdf",
      filePath: "seeded/passport_sharma.pdf", fileSize: 245000, pageCount: 1,
      docType: "passport", classificationConfidence: 0.96, status: "extracted",
    },
  });
  const docLicence = await prisma.document.create({
    data: {
      caseId: caseA.id, filename: "drivers_licence_sharma.jpg", mimeType: "image/jpeg",
      filePath: "seeded/drivers_licence_sharma.jpg", fileSize: 180000, pageCount: 1,
      docType: "licence", classificationConfidence: 0.94, status: "extracted",
    },
  });
  const docPayslip1 = await prisma.document.create({
    data: {
      caseId: caseA.id, filename: "payslip_techcorp_nov2019.pdf", mimeType: "application/pdf",
      filePath: "seeded/payslip_techcorp_nov2019.pdf", fileSize: 120000, pageCount: 1,
      docType: "payslip", classificationConfidence: 0.91, status: "extracted",
    },
  });
  const docPayslip2 = await prisma.document.create({
    data: {
      caseId: caseA.id, filename: "payslip_techcorp_mar2021.pdf", mimeType: "application/pdf",
      filePath: "seeded/payslip_techcorp_mar2021.pdf", fileSize: 118000, pageCount: 1,
      docType: "payslip", classificationConfidence: 0.90, status: "extracted",
    },
  });
  const docDegree = await prisma.document.create({
    data: {
      caseId: caseA.id, filename: "degree_unimelb.pdf", mimeType: "application/pdf",
      filePath: "seeded/degree_unimelb.pdf", fileSize: 340000, pageCount: 1,
      docType: "education_cert", classificationConfidence: 0.97, status: "extracted",
    },
  });
  const docEmployment = await prisma.document.create({
    data: {
      caseId: caseA.id, filename: "employment_letter_techcorp.pdf", mimeType: "application/pdf",
      filePath: "seeded/employment_letter_techcorp.pdf", fileSize: 95000, pageCount: 1,
      docType: "employment_letter", classificationConfidence: 0.93, status: "extracted",
    },
  });

  const factsA = [
    { documentId: docPassport.id, entityType: "person" as const, fieldName: "full_name", fieldValue: "Priya Ananya Sharma", confidence: 0.98 },
    { documentId: docPassport.id, entityType: "person" as const, fieldName: "date_of_birth", fieldValue: "1992-03-15", confidence: 0.97 },
    { documentId: docPassport.id, entityType: "person" as const, fieldName: "nationality", fieldValue: "Australian", confidence: 0.99 },
    { documentId: docPassport.id, entityType: "document_meta" as const, fieldName: "passport_number", fieldValue: "PA1234567", confidence: 0.99 },
    { documentId: docPassport.id, entityType: "document_meta" as const, fieldName: "expiry_date", fieldValue: "2031-06-22", confidence: 0.95 },
    { documentId: docLicence.id, entityType: "person" as const, fieldName: "full_name", fieldValue: "Priya A Sharma", confidence: 0.95 },
    { documentId: docLicence.id, entityType: "person" as const, fieldName: "date_of_birth", fieldValue: "1992-03-15", confidence: 0.96 },
    { documentId: docLicence.id, entityType: "address" as const, fieldName: "address", fieldValue: "42 Smith Street, Melbourne VIC 3000", confidence: 0.92 },
    { documentId: docPayslip1.id, entityType: "employer" as const, fieldName: "employer_name", fieldValue: "TechCorp Australia Pty Ltd", confidence: 0.94 },
    { documentId: docPayslip1.id, entityType: "person" as const, fieldName: "employee_name", fieldValue: "Priya Sharma", confidence: 0.93 },
    { documentId: docPayslip1.id, entityType: "income" as const, fieldName: "gross_pay", fieldValue: "8500.00", confidence: 0.91 },
    { documentId: docPayslip1.id, entityType: "income" as const, fieldName: "pay_period_start", fieldValue: "2019-11-01", confidence: 0.90 },
    { documentId: docPayslip1.id, entityType: "income" as const, fieldName: "pay_period_end", fieldValue: "2019-11-30", confidence: 0.90 },
    { documentId: docPayslip2.id, entityType: "employer" as const, fieldName: "employer_name", fieldValue: "TechCorp Australia Pty Ltd", confidence: 0.94 },
    { documentId: docPayslip2.id, entityType: "income" as const, fieldName: "gross_pay", fieldValue: "9200.00", confidence: 0.91 },
    { documentId: docPayslip2.id, entityType: "income" as const, fieldName: "pay_period_start", fieldValue: "2021-03-01", confidence: 0.90 },
    { documentId: docPayslip2.id, entityType: "income" as const, fieldName: "pay_period_end", fieldValue: "2021-03-31", confidence: 0.90 },
    { documentId: docDegree.id, entityType: "education" as const, fieldName: "institution_name", fieldValue: "University of Melbourne", confidence: 0.97 },
    { documentId: docDegree.id, entityType: "education" as const, fieldName: "qualification", fieldValue: "Bachelor of Computer Science", confidence: 0.96 },
    { documentId: docDegree.id, entityType: "education" as const, fieldName: "graduation_date", fieldValue: "2013-12-15", confidence: 0.95 },
    { documentId: docDegree.id, entityType: "person" as const, fieldName: "student_name", fieldValue: "Priya Ananya Sharma", confidence: 0.97 },
    { documentId: docEmployment.id, entityType: "employer" as const, fieldName: "employer_name", fieldValue: "TechCorp Australia Pty Ltd", confidence: 0.95 },
    { documentId: docEmployment.id, entityType: "employer" as const, fieldName: "position", fieldValue: "Senior Software Engineer", confidence: 0.94 },
    { documentId: docEmployment.id, entityType: "employer" as const, fieldName: "start_date", fieldValue: "2019-11-01", confidence: 0.92 },
    { documentId: docEmployment.id, entityType: "address" as const, fieldName: "address", fieldValue: "15 Queen Road, Sydney NSW 2000", confidence: 0.88 },
    { documentId: docEmployment.id, entityType: "employer" as const, fieldName: "previous_employer", fieldValue: "DataSoft Solutions Pty Ltd", confidence: 0.85 },
    { documentId: docEmployment.id, entityType: "employer" as const, fieldName: "previous_start_date", fieldValue: "2017-06-01", confidence: 0.83 },
    { documentId: docEmployment.id, entityType: "employer" as const, fieldName: "previous_end_date", fieldValue: "2019-02-28", confidence: 0.83 },
  ];

  for (const fact of factsA) {
    await prisma.extractedFact.create({
      data: {
        ...fact,
        gemmaModel: "mock-gemma4-e4b",
        extractionPromptVersion: "v1",
      },
    });
  }

  await prisma.entity.createMany({
    data: [
      { caseId: caseA.id, entityType: "person", canonicalValue: "Priya Ananya Sharma", variants: ["Priya Sharma", "Priya A Sharma", "P. A. Sharma"] },
      { caseId: caseA.id, entityType: "address", canonicalValue: "42 Smith Street, Melbourne VIC 3000", variants: ["42 Smith St, Melbourne VIC 3000"], dateFrom: new Date("2020-01-15") },
      { caseId: caseA.id, entityType: "address", canonicalValue: "15 Queen Road, Sydney NSW 2000", variants: ["15 Queen Rd, Sydney NSW 2000"], dateFrom: new Date("2017-06-01"), dateTo: new Date("2019-12-31") },
      { caseId: caseA.id, entityType: "employer", canonicalValue: "TechCorp Australia Pty Ltd", variants: ["TechCorp Australia"], dateFrom: new Date("2019-11-01") },
      { caseId: caseA.id, entityType: "employer", canonicalValue: "DataSoft Solutions Pty Ltd", variants: ["DataSoft Solutions"], dateFrom: new Date("2017-06-01"), dateTo: new Date("2019-02-28") },
      { caseId: caseA.id, entityType: "education", canonicalValue: "Bachelor of Computer Science \u2014 University of Melbourne", variants: ["B.CompSci, University of Melbourne"], dateFrom: new Date("2010-03-01"), dateTo: new Date("2013-12-15") },
    ],
  });

  const findingA1 = await prisma.finding.create({
    data: {
      caseId: caseA.id, severity: "critical", findingType: "contradiction",
      title: "Address mismatch between driver licence and employment letter",
      description: "The address on the driver licence (42 Smith Street, Melbourne VIC 3000) does not match the address on the employment letter (15 Queen Road, Sydney NSW 2000).",
      reasoning: "Driver licence (page 1) shows address as '42 Smith Street, Melbourne VIC 3000'. Employment letter (page 1) shows employee address as '15 Queen Road, Sydney NSW 2000' for the period starting June 2017. These are different cities. The licence was issued after the employment letter period, suggesting a possible move, but no rental agreement or utility bill confirms Sydney residence during 2017-2019.",
      sourceFacts: [`${docLicence.id}:1`, `${docEmployment.id}:1`],
      confidence: 0.92,
    },
  });

  const findingA2 = await prisma.finding.create({
    data: {
      caseId: caseA.id, severity: "warning", findingType: "gap",
      title: "Employment gap: March 2019 to October 2019",
      description: "There is an 8-month gap between employment at DataSoft Solutions (ended February 2019) and TechCorp Australia (started November 2019).",
      reasoning: "Employment letter states DataSoft Solutions employment ended February 2019. TechCorp payslip begins November 2019. No evidence covers March 2019 to October 2019.",
      sourceFacts: [`${docEmployment.id}:1`, `${docPayslip1.id}:1`],
      confidence: 0.88,
    },
  });

  const findingA3 = await prisma.finding.create({
    data: {
      caseId: caseA.id, severity: "warning", findingType: "unsupported",
      title: "Payslips cover only 18 of claimed 36 months",
      description: "The applicant claims 3+ years of skilled employment, but payslip evidence covers approximately 18 months.",
      reasoning: "Workflow requires 36 months of employment evidence. Payslips from TechCorp cover November 2019 onwards. Only 2 payslips provided (Nov 2019 and Mar 2021), leaving significant gaps in payslip coverage.",
      sourceFacts: [`${docPayslip1.id}:1`, `${docPayslip2.id}:1`],
      confidence: 0.85,
    },
  });

  await prisma.finding.create({
    data: {
      caseId: caseA.id, severity: "warning", findingType: "missing",
      title: "No English language test results provided",
      description: "The AU Skilled Worker workflow requires English language test results. No such document has been uploaded.",
      reasoning: "Workflow requirement 'English language test results' is marked as required. No documents of type 'language_test' found in this case.",
      sourceFacts: [],
      confidence: 0.99,
    },
  });

  await prisma.finding.create({
    data: {
      caseId: caseA.id, severity: "info", findingType: "ambiguous",
      title: "Name appears in multiple formats across documents",
      description: "The applicant's name appears as 'Priya Ananya Sharma', 'Priya Sharma', and 'Priya A Sharma' across documents. These likely refer to the same person.",
      reasoning: "Passport: 'Priya Ananya Sharma'. Payslip: 'Priya Sharma'. Licence: 'Priya A Sharma'. All share surname 'Sharma' and first name 'Priya'. Variations are common abbreviations.",
      sourceFacts: [`${docPassport.id}:1`, `${docPayslip1.id}:1`, `${docLicence.id}:1`],
      confidence: 0.95,
    },
  });

  await prisma.followUpRequest.createMany({
    data: [
      { caseId: caseA.id, findingId: findingA2.id, requestType: "document", description: "Please provide evidence covering the employment period March 2019 to October 2019 (employment letter, payslips, or statutory declaration).", suggestedDocTypes: ["employment_letter", "payslip"], priority: "high" },
      { caseId: caseA.id, requestType: "document", description: "Please provide English language test results (IELTS, PTE Academic, or equivalent).", suggestedDocTypes: ["language_test"], priority: "high" },
      { caseId: caseA.id, findingId: findingA1.id, requestType: "document", description: "Please provide rental agreement or utility bills confirming Sydney residence during 2017-2019.", suggestedDocTypes: ["lease", "utility_bill"], priority: "medium" },
      { caseId: caseA.id, findingId: findingA3.id, requestType: "document", description: "Please provide additional payslips covering the full employment claim period.", suggestedDocTypes: ["payslip"], priority: "medium" },
    ],
  });

  await prisma.analysisRun.create({
    data: {
      caseId: caseA.id, status: "completed", gemmaModel: "mock-gemma4-e4b",
      totalTokens: 4850, documentsProcessed: 6, findingsGenerated: 5,
      startedAt: new Date(Date.now() - 120000), completedAt: new Date(Date.now() - 60000),
    },
  });

  await prisma.auditEvent.createMany({
    data: [
      { caseId: caseA.id, eventType: "upload", details: { filename: "passport_sharma.pdf", docType: "passport" }, createdAt: new Date(Date.now() - 300000) },
      { caseId: caseA.id, eventType: "upload", details: { filename: "drivers_licence_sharma.jpg", docType: "licence" }, createdAt: new Date(Date.now() - 290000) },
      { caseId: caseA.id, eventType: "upload", details: { filename: "payslip_techcorp_nov2019.pdf", docType: "payslip" }, createdAt: new Date(Date.now() - 280000) },
      { caseId: caseA.id, eventType: "upload", details: { filename: "payslip_techcorp_mar2021.pdf", docType: "payslip" }, createdAt: new Date(Date.now() - 270000) },
      { caseId: caseA.id, eventType: "upload", details: { filename: "degree_unimelb.pdf", docType: "education_cert" }, createdAt: new Date(Date.now() - 260000) },
      { caseId: caseA.id, eventType: "upload", details: { filename: "employment_letter_techcorp.pdf", docType: "employment_letter" }, createdAt: new Date(Date.now() - 250000) },
      { caseId: caseA.id, eventType: "analysis_start", details: { documentsCount: 6 }, createdAt: new Date(Date.now() - 120000) },
      { caseId: caseA.id, eventType: "analysis_complete", details: { findingsCount: 5, completenessScore: 0.68 }, createdAt: new Date(Date.now() - 60000) },
    ],
  });

  // --- Demo Case B: James Chen (US) ---

  const caseB = await prisma.case.create({
    data: {
      templateId: usTemplate.id,
      applicantName: "James Wei Chen",
      applicantDob: new Date("1988-07-22"),
      applicantEmail: "james.chen@email.com",
      applicantPhone: "+1 415 555 0198",
      status: "reviewed",
      completenessScore: 0.54,
      flagCount: 4,
    },
  });

  await prisma.applicantClaim.createMany({
    data: [
      { caseId: caseB.id, claimType: "identity", description: "Chinese citizen applying for H-1B" },
      { caseId: caseB.id, claimType: "employment_history", description: "10 years of software engineering experience", dateFrom: new Date("2014-01-01"), dateTo: new Date("2024-01-01") },
      { caseId: caseB.id, claimType: "education", description: "Bachelor of Marketing, Shanghai University", dateFrom: new Date("2006-09-01"), dateTo: new Date("2010-06-30") },
      { caseId: caseB.id, claimType: "income", description: "Current salary $145,000/year" },
    ],
  });

  const docPassportB = await prisma.document.create({
    data: {
      caseId: caseB.id, filename: "passport_chen.pdf", mimeType: "application/pdf",
      filePath: "seeded/passport_chen.pdf", fileSize: 230000, pageCount: 1,
      docType: "passport", classificationConfidence: 0.95, status: "extracted",
    },
  });
  const docResumeB = await prisma.document.create({
    data: {
      caseId: caseB.id, filename: "resume_chen.pdf", mimeType: "application/pdf",
      filePath: "seeded/resume_chen.pdf", fileSize: 95000, pageCount: 2,
      docType: "resume", classificationConfidence: 0.92, status: "extracted",
    },
  });
  const docDegreeB = await prisma.document.create({
    data: {
      caseId: caseB.id, filename: "degree_shanghai_uni.pdf", mimeType: "application/pdf",
      filePath: "seeded/degree_shanghai_uni.pdf", fileSize: 280000, pageCount: 1,
      docType: "education_cert", classificationConfidence: 0.94, status: "extracted",
    },
  });
  const docEmploymentB = await prisma.document.create({
    data: {
      caseId: caseB.id, filename: "employment_letter_globaltech.pdf", mimeType: "application/pdf",
      filePath: "seeded/employment_letter_globaltech.pdf", fileSize: 88000, pageCount: 1,
      docType: "employment_letter", classificationConfidence: 0.91, status: "extracted",
    },
  });
  const docPaystubB = await prisma.document.create({
    data: {
      caseId: caseB.id, filename: "paystubs_globaltech_q4_2023.pdf", mimeType: "application/pdf",
      filePath: "seeded/paystubs_globaltech_q4_2023.pdf", fileSize: 145000, pageCount: 3,
      docType: "payslip", classificationConfidence: 0.89, status: "extracted",
    },
  });

  const factsB = [
    { documentId: docPassportB.id, entityType: "person" as const, fieldName: "full_name", fieldValue: "James Wei Chen", confidence: 0.97 },
    { documentId: docPassportB.id, entityType: "person" as const, fieldName: "date_of_birth", fieldValue: "1988-07-22", confidence: 0.98 },
    { documentId: docPassportB.id, entityType: "person" as const, fieldName: "nationality", fieldValue: "Chinese", confidence: 0.99 },
    { documentId: docPassportB.id, entityType: "document_meta" as const, fieldName: "expiry_date", fieldValue: "2028-11-15", confidence: 0.96 },
    { documentId: docResumeB.id, entityType: "person" as const, fieldName: "full_name", fieldValue: "James Chen", confidence: 0.95 },
    { documentId: docResumeB.id, entityType: "employer" as const, fieldName: "employer_name", fieldValue: "GlobalTech Inc", confidence: 0.93 },
    { documentId: docResumeB.id, entityType: "employer" as const, fieldName: "position", fieldValue: "Senior Software Engineer", confidence: 0.92 },
    { documentId: docResumeB.id, entityType: "employer" as const, fieldName: "start_date", fieldValue: "2014-03-01", confidence: 0.88 },
    { documentId: docResumeB.id, entityType: "employer" as const, fieldName: "end_date", fieldValue: "present", confidence: 0.85 },
    { documentId: docDegreeB.id, entityType: "education" as const, fieldName: "institution_name", fieldValue: "Shanghai University", confidence: 0.96 },
    { documentId: docDegreeB.id, entityType: "education" as const, fieldName: "qualification", fieldValue: "Bachelor of Marketing", confidence: 0.95 },
    { documentId: docDegreeB.id, entityType: "education" as const, fieldName: "graduation_date", fieldValue: "2010-06-30", confidence: 0.94 },
    { documentId: docEmploymentB.id, entityType: "employer" as const, fieldName: "employer_name", fieldValue: "GlobalTech Inc.", confidence: 0.94 },
    { documentId: docEmploymentB.id, entityType: "employer" as const, fieldName: "position", fieldValue: "Software Engineer", confidence: 0.93 },
    { documentId: docEmploymentB.id, entityType: "employer" as const, fieldName: "start_date", fieldValue: "2018-06-15", confidence: 0.91 },
    { documentId: docEmploymentB.id, entityType: "income" as const, fieldName: "salary", fieldValue: "145000", confidence: 0.92 },
    { documentId: docPaystubB.id, entityType: "income" as const, fieldName: "gross_pay", fieldValue: "12083.33", confidence: 0.90 },
    { documentId: docPaystubB.id, entityType: "income" as const, fieldName: "pay_period_start", fieldValue: "2023-10-01", confidence: 0.89 },
    { documentId: docPaystubB.id, entityType: "income" as const, fieldName: "pay_period_end", fieldValue: "2023-12-31", confidence: 0.89 },
  ];

  for (const fact of factsB) {
    await prisma.extractedFact.create({
      data: { ...fact, gemmaModel: "mock-gemma4-e4b", extractionPromptVersion: "v1" },
    });
  }

  await prisma.entity.createMany({
    data: [
      { caseId: caseB.id, entityType: "person", canonicalValue: "James Wei Chen", variants: ["James Chen", "CHEN, JAMES WEI"] },
      { caseId: caseB.id, entityType: "employer", canonicalValue: "GlobalTech Inc.", variants: ["GlobalTech Inc", "GlobalTech"], dateFrom: new Date("2018-06-15") },
      { caseId: caseB.id, entityType: "education", canonicalValue: "Bachelor of Marketing \u2014 Shanghai University", variants: ["B.Marketing, Shanghai University"], dateFrom: new Date("2006-09-01"), dateTo: new Date("2010-06-30") },
    ],
  });

  await prisma.finding.create({
    data: {
      caseId: caseB.id, severity: "critical", findingType: "unsupported",
      title: "Resume claims 10 years experience but employment letter shows 6 years",
      description: "Resume states employment at GlobalTech since March 2014, but the employment verification letter states start date of June 2018 \u2014 a 4-year discrepancy.",
      reasoning: "Resume (page 1) lists GlobalTech start date as March 2014. Employment letter (page 1) states 'Date of Joining: June 15, 2018'. This is a 4-year discrepancy. Resume claims ~10 years total experience, but verifiable employment letter only confirms ~6 years.",
      sourceFacts: [`${docResumeB.id}:1`, `${docEmploymentB.id}:1`],
      confidence: 0.94,
    },
  });

  await prisma.finding.create({
    data: {
      caseId: caseB.id, severity: "critical", findingType: "contradiction",
      title: "Degree field 'Marketing' does not match job role 'Software Engineer'",
      description: "The applicant's degree is in Marketing, but the H-1B petition is for a Software Engineer specialty occupation role. The degree may not directly qualify for the specialty occupation requirement.",
      reasoning: "Degree certificate (page 1): 'Bachelor of Marketing'. Employment letter (page 1): position 'Software Engineer'. H-1B requires the role to be a specialty occupation typically needing a degree in a related field. Marketing degree does not directly relate to Software Engineering.",
      sourceFacts: [`${docDegreeB.id}:1`, `${docEmploymentB.id}:1`],
      confidence: 0.91,
    },
  });

  await prisma.finding.create({
    data: {
      caseId: caseB.id, severity: "warning", findingType: "missing",
      title: "No prevailing wage determination documentation",
      description: "The US Employment Visa workflow requires prevailing wage determination. No such document has been provided.",
      reasoning: "Workflow requirement 'Prevailing wage determination' is marked as required. No relevant documents found.",
      sourceFacts: [],
      confidence: 0.99,
    },
  });

  await prisma.finding.create({
    data: {
      caseId: caseB.id, severity: "info", findingType: "ambiguous",
      title: "Passport valid through 2028",
      description: "Passport expiry date is November 2028. No issue with document validity.",
      reasoning: "Passport (page 1) shows expiry date 2028-11-15. This is valid for the visa application period.",
      sourceFacts: [`${docPassportB.id}:1`],
      confidence: 0.99,
    },
  });

  await prisma.finding.create({
    data: {
      caseId: caseB.id, severity: "info", findingType: "ambiguous",
      title: "Pay stubs consistent with claimed salary",
      description: "Q4 2023 pay stubs show monthly gross of $12,083.33, consistent with annual salary of $145,000.",
      reasoning: "Employment letter states salary $145,000/year. Pay stub shows $12,083.33/month gross. $12,083.33 \u00d7 12 = $145,000. Amounts are consistent.",
      sourceFacts: [`${docPaystubB.id}:1`, `${docEmploymentB.id}:1`],
      confidence: 0.97,
    },
  });

  await prisma.followUpRequest.createMany({
    data: [
      { caseId: caseB.id, requestType: "clarification", description: "Please clarify the discrepancy between the resume start date (March 2014) and the employment letter start date (June 2018) at GlobalTech. Were there prior roles at the same company or a different employer?", suggestedDocTypes: ["employment_letter"], priority: "high" },
      { caseId: caseB.id, requestType: "document", description: "Please provide evidence that a Marketing degree qualifies for the Software Engineer specialty occupation (e.g., professional certifications, relevant coursework, or credential evaluation).", suggestedDocTypes: ["skills_assessment", "education_cert"], priority: "high" },
      { caseId: caseB.id, requestType: "document", description: "Please provide prevailing wage determination documentation.", suggestedDocTypes: ["other"], priority: "high" },
    ],
  });

  await prisma.analysisRun.create({
    data: {
      caseId: caseB.id, status: "completed", gemmaModel: "mock-gemma4-e4b",
      totalTokens: 3920, documentsProcessed: 5, findingsGenerated: 5,
      startedAt: new Date(Date.now() - 90000), completedAt: new Date(Date.now() - 30000),
    },
  });

  await prisma.auditEvent.createMany({
    data: [
      { caseId: caseB.id, eventType: "upload", details: { filename: "passport_chen.pdf" }, createdAt: new Date(Date.now() - 200000) },
      { caseId: caseB.id, eventType: "upload", details: { filename: "resume_chen.pdf" }, createdAt: new Date(Date.now() - 190000) },
      { caseId: caseB.id, eventType: "upload", details: { filename: "degree_shanghai_uni.pdf" }, createdAt: new Date(Date.now() - 180000) },
      { caseId: caseB.id, eventType: "upload", details: { filename: "employment_letter_globaltech.pdf" }, createdAt: new Date(Date.now() - 170000) },
      { caseId: caseB.id, eventType: "upload", details: { filename: "paystubs_globaltech_q4_2023.pdf" }, createdAt: new Date(Date.now() - 160000) },
      { caseId: caseB.id, eventType: "analysis_start", details: { documentsCount: 5 }, createdAt: new Date(Date.now() - 90000) },
      { caseId: caseB.id, eventType: "analysis_complete", details: { findingsCount: 5, completenessScore: 0.54 }, createdAt: new Date(Date.now() - 30000) },
    ],
  });

  console.log("Seed complete!");
  console.log(`  - 2 workflow templates (AU, US)`);
  console.log(`  - 2 demo cases (Priya Sharma AU, James Chen US)`);
  console.log(`  - 11 documents with extracted facts`);
  console.log(`  - 10 findings`);
  console.log(`  - 7 follow-up requests`);
}

main()
  .catch((e) => {
    console.error("Seed failed:", e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
