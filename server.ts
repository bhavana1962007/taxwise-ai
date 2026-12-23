import 'dotenv/config';
import express, { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { z } from 'zod';
import { compareTaxRegimes, DEFAULT_TAX_PROFILE, formatINR } from './src/lib/taxEngine.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

const taxProfileSchema = z.object({
  financialYear: z.literal('2025-26').default('2025-26'),
  ageGroup: z.enum(['below60', 'senior60to79', 'super80plus']).default('below60'),
  isSalaried: z.boolean().default(true),
  isMetro: z.boolean().default(true),
  employerType: z.enum(['private', 'government']).default('private'),
  annualSalary: z.number().finite().min(0).max(500_000_000).default(0),
  basicSalary: z.number().finite().min(0).max(500_000_000).default(0),
  hraReceived: z.number().finite().min(0).max(200_000_000).default(0),
  rentPaidAnnual: z.number().finite().min(0).max(200_000_000).default(0),
  businessFreelanceIncome: z.number().finite().min(0).max(500_000_000).default(0),
  rentalIncome: z.number().finite().min(0).max(200_000_000).default(0),
  interestOtherIncome: z.number().finite().min(0).max(200_000_000).default(0),
  savingsAccountInterest: z.number().finite().min(0).max(50_000_000).default(0),
  stcgEquity111A: z.number().finite().min(0).max(500_000_000).default(0),
  ltcgEquity112A: z.number().finite().min(0).max(500_000_000).default(0),
  sec80C: z.number().finite().min(0).max(10_000_000).default(0),
  sec80CCD1B: z.number().finite().min(0).max(5_000_000).default(0),
  sec80CCD2: z.number().finite().min(0).max(50_000_000).default(0),
  sec80DSelf: z.number().finite().min(0).max(5_000_000).default(0),
  sec80DParents: z.number().finite().min(0).max(5_000_000).default(0),
  parentsAreSenior: z.boolean().default(false),
  sec80E: z.number().finite().min(0).max(10_000_000).default(0),
  sec80G: z.number().finite().min(0).max(50_000_000).default(0),
  homeLoanInterest24b: z.number().finite().min(0).max(10_000_000).default(0),
  professionalTax: z.number().finite().min(0).max(100_000).default(0),
  otherExemptions: z.number().finite().min(0).max(50_000_000).default(0),
});

const parseRequestSchema = z.object({
  text: z.string().trim().min(5, 'Please enter at least a short description of your income or deductions.').max(2000),
  currentProfile: taxProfileSchema.optional(),
});

const optimizeRequestSchema = z.object({
  profile: taxProfileSchema,
});

const explainRequestSchema = z.object({
  question: z.string().trim().min(3).max(1200),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().max(3000),
      })
    )
    .max(10)
    .optional(),
  profile: taxProfileSchema.optional(),
});

function formatGeminiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('PERMISSION_DENIED') || raw.includes('API_KEY_INVALID') || raw.includes('403')) {
    return {
      status: 403,
      message: 'The AI service could not verify the configured API key. Please check Settings > Secrets.',
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return {
      status: 429,
      message: 'AI rate limit reached right now. Please wait a moment and try again.',
    };
  }
  return {
    status: 500,
    message: 'Unable to reach the AI advisor right now. Please try again in a moment.',
  };
}

function summarizeProfileAnonymized(profile: z.infer<typeof taxProfileSchema>) {
  const cmp = compareTaxRegimes(profile);
  return {
    cmp,
    contextText: [
      `Financial Year: 2025-26 (AY 2026-27)`,
      `Age Group: ${profile.ageGroup}, Salaried: ${profile.isSalaried ? 'Yes' : 'No'}, Metro: ${profile.isMetro ? 'Yes' : 'No'}, Employer: ${profile.employerType}`,
      `Gross Total Income: ${formatINR(cmp.newRegime.grossTotalIncome)}`,
      `Salary: ${formatINR(profile.annualSalary)} (Basic: ${formatINR(profile.basicSalary)}, HRA Recd: ${formatINR(profile.hraReceived)}, Rent Paid: ${formatINR(profile.rentPaidAnnual)})`,
      `Freelance/Business: ${formatINR(profile.businessFreelanceIncome)}, Rental Income: ${formatINR(profile.rentalIncome)}, Interest/Other: ${formatINR(profile.interestOtherIncome)} (Savings Int: ${formatINR(profile.savingsAccountInterest)})`,
      `Capital Gains: STCG 111A = ${formatINR(profile.stcgEquity111A)}, LTCG 112A = ${formatINR(profile.ltcgEquity112A)}`,
      `Claimed Deductions: 80C=${formatINR(profile.sec80C)}, 80CCD(1B)=${formatINR(profile.sec80CCD1B)}, 80CCD(2)=${formatINR(profile.sec80CCD2)}, 80D Self=${formatINR(profile.sec80DSelf)}, 80D Parents=${formatINR(profile.sec80DParents)} (Parents Senior: ${profile.parentsAreSenior}), 24(b)=${formatINR(profile.homeLoanInterest24b)}, 80E=${formatINR(profile.sec80E)}, 80G=${formatINR(profile.sec80G)}, OtherExemptions=${formatINR(profile.otherExemptions)}`,
      `Computed HRA Exemption (Old): ${formatINR(cmp.hraComputed)}`,
      `Old Regime Total Deductions: ${formatINR(cmp.oldRegime.totalDeductions)}, Taxable Income: ${formatINR(cmp.oldRegime.totalTaxableIncome)}, Tax Liability: ${formatINR(cmp.oldRegime.totalTaxLiability)} (${cmp.oldRegime.effectiveTaxRate}%)`,
      `New Regime Total Deductions: ${formatINR(cmp.newRegime.totalDeductions)}, Taxable Income: ${formatINR(cmp.newRegime.totalTaxableIncome)}, Tax Liability: ${formatINR(cmp.newRegime.totalTaxLiability)} (${cmp.newRegime.effectiveTaxRate}%)`,
      `Recommended Regime: ${cmp.recommended.toUpperCase()} (Annual Savings: ${formatINR(cmp.annualSavings)})`,
      `Extra Old-Regime Deductions Needed to Beat New: ${cmp.breakevenExtraDeductions === null ? 'Not achievable within ₹20L extra' : formatINR(cmp.breakevenExtraDeductions)}`,
    ].join('\n'),
  };
}

async function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok', financialYear: '2025-26', aiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()) });
  });

  // Authoritative deterministic tax calculation route
  app.post('/api/tax/compute', (req: Request, res: Response) => {
    const parsed = taxProfileSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid tax profile input.', details: parsed.error.flatten() });
      return;
    }
    const result = compareTaxRegimes(parsed.data);
    res.json(result);
  });

  // NLP Income & Deduction Parser (Objective 2)
  app.post('/api/tax/parse-profile', async (req: Request, res: Response) => {
    const parsed = parseRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please provide a valid description (5–2000 characters).' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'AI parsing is unavailable because no GEMINI_API_KEY is configured in Settings > Secrets.',
      });
      return;
    }

    const baseline = parsed.data.currentProfile ?? DEFAULT_TAX_PROFILE;

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        store: false,
        system_instruction:
          'You extract structured Indian Income Tax FY 2025-26 figures (in INR rupees, not lakhs—e.g. "18.5L" = 1850000, "28k/month rent" = 336000 annual rent) from natural-language user notes. ' +
          'Do not calculate final taxes. Only extract fields clearly mentioned or reasonably implied (e.g., if annual salary is mentioned without basic salary, estimate basicSalary as 50% of annualSalary and mention that assumption in notes). ' +
          'Never fabricate PII. Flag any amount that exceeds statutory FY 2025-26 caps (80C: ₹1,50,000; 80CCD(1B): ₹50,000; 80D self: ₹25,000/₹50,000; 24(b): ₹2,00,000) in flags.',
        input: `Existing baseline values (keep unchanged only when not mentioned by the user):\n${JSON.stringify(baseline)}\n\nUser input:\n"""${parsed.data.text}"""`,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              extractedUpdates: {
                type: 'object',
                properties: {
                  ageGroup: { type: 'string', enum: ['below60', 'senior60to79', 'super80plus'] },
                  isSalaried: { type: 'boolean' },
                  isMetro: { type: 'boolean' },
                  employerType: { type: 'string', enum: ['private', 'government'] },
                  annualSalary: { type: 'number' },
                  basicSalary: { type: 'number' },
                  hraReceived: { type: 'number' },
                  rentPaidAnnual: { type: 'number' },
                  businessFreelanceIncome: { type: 'number' },
                  rentalIncome: { type: 'number' },
                  interestOtherIncome: { type: 'number' },
                  savingsAccountInterest: { type: 'number' },
                  stcgEquity111A: { type: 'number' },
                  ltcgEquity112A: { type: 'number' },
                  sec80C: { type: 'number' },
                  sec80CCD1B: { type: 'number' },
                  sec80CCD2: { type: 'number' },
                  sec80DSelf: { type: 'number' },
                  sec80DParents: { type: 'number' },
                  parentsAreSenior: { type: 'boolean' },
                  sec80E: { type: 'number' },
                  sec80G: { type: 'number' },
                  homeLoanInterest24b: { type: 'number' },
                  professionalTax: { type: 'number' },
                  otherExemptions: { type: 'number' },
                },
              },
              summary: { type: 'string', description: 'Concise 1-2 sentence summary of what was parsed.' },
              assumptions: {
                type: 'array',
                items: { type: 'string' },
                description: 'Any assumptions made, e.g. estimating basic salary as 50% of CTC.',
              },
              flags: {
                type: 'array',
                items: { type: 'string' },
                description: 'Any statutory limit warnings or missing fields to double-check.',
              },
            },
            required: ['extractedUpdates', 'summary', 'assumptions', 'flags'],
          },
        },
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        res.status(502).json({ error: 'Received an empty response from the AI parser.' });
        return;
      }

      const data = JSON.parse(rawText);
      const mergedProfile = taxProfileSchema.safeParse({ ...baseline, ...data.extractedUpdates });
      if (!mergedProfile.success) {
        res.status(502).json({ error: 'Parsed values could not be validated. Please refine your description.' });
        return;
      }

      res.json({
        updatedProfile: mergedProfile.data,
        appliedFields: Object.keys(data.extractedUpdates || {}),
        summary: String(data.summary || ''),
        assumptions: Array.isArray(data.assumptions) ? data.assumptions.slice(0, 6) : [],
        flags: Array.isArray(data.flags) ? data.flags.slice(0, 6) : [],
      });
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // AI Optimisation Recommendations (Objective 4)
  app.post('/api/tax/optimize', async (req: Request, res: Response) => {
    const parsed = optimizeRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid tax profile supplied.' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'AI advisor is unavailable because no GEMINI_API_KEY is configured in Settings > Secrets.',
      });
      return;
    }

    const { cmp, contextText } = summarizeProfileAnonymized(parsed.data.profile);

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        store: false,
        system_instruction:
          'You are a careful, practical Indian Income Tax Planning Assistant for FY 2025-26 (AY 2026-27, post-Union Budget 2025). ' +
          'The deterministic engine has already computed the exact tax figures provided below—DO NOT contradict or re-invent those totals. ' +
          'Remember key FY 2025-26 rules: New Regime gives ₹75,000 standard deduction, zero tax up to ₹12,00,000 normal taxable income via u/s 87A rebate (₹12.75L for salaried), and allows Employer NPS u/s 80CCD(2) up to 14% of basic salary (private & govt). Old Regime allows 80C (₹1.5L), 80CCD(1B) (₹50k), 80D (₹25k/₹50k), HRA u/s 10(13A), 24(b) (₹2L). ' +
          'Provide 4 to 6 prioritized, concrete, realistic recommendations tailored strictly to this anonymized taxpayer profile. Never recommend illegal tax evasion. For each item, estimate annual tax saving honestly in INR (0 if already maxed or structural planning tip) and name which regime benefits. Always keep language clear and plain.',
        input: contextText,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              executiveSummary: { type: 'string' },
              keyTradeoff: { type: 'string' },
              recommendations: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    title: { type: 'string' },
                    section: { type: 'string' },
                    priority: { type: 'string', enum: ['High', 'Medium', 'Low'] },
                    appliesTo: { type: 'string', enum: ['New Regime', 'Old Regime', 'Both Regimes'] },
                    estimatedAnnualSaving: { type: 'number' },
                    actionStep: { type: 'string' },
                    rationale: { type: 'string' },
                  },
                  required: [
                    'title',
                    'section',
                    'priority',
                    'appliesTo',
                    'estimatedAnnualSaving',
                    'actionStep',
                    'rationale',
                  ],
                },
              },
              governanceNote: { type: 'string' },
            },
            required: ['executiveSummary', 'keyTradeoff', 'recommendations', 'governanceNote'],
          },
        },
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        res.status(502).json({ error: 'Received an empty response from the AI advisor.' });
        return;
      }

      const advice = JSON.parse(rawText);
      res.json({
        ...advice,
        computedBasis: {
          recommended: cmp.recommended,
          annualSavings: cmp.annualSavings,
          oldTax: cmp.oldRegime.totalTaxLiability,
          newTax: cmp.newRegime.totalTaxLiability,
        },
      });
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // Tax Concepts & Q&A Explainer (Objective 1 & 4)
  app.post('/api/tax/explain', async (req: Request, res: Response) => {
    const parsed = explainRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please enter a valid tax question (3–1200 characters).' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'AI explainer is unavailable because no GEMINI_API_KEY is configured in Settings > Secrets.',
      });
      return;
    }

    const contextSection = parsed.data.profile
      ? `\n\nCurrent Anonymized Taxpayer Snapshot:\n${summarizeProfileAnonymized(parsed.data.profile).contextText}`
      : '';

    const historyText =
      parsed.data.history && parsed.data.history.length > 0
        ? `\n\nRecent conversation:\n${parsed.data.history
            .map((m) => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.content}`)
            .join('\n')}`
        : '';

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        store: false,
        system_instruction:
          'You are a knowledgeable, clear Indian Tax Planning Educator for FY 2025-26 (AY 2026-27, Finance Act 2025). ' +
          'Explain tax concepts accurately in plain English using concise paragraphs and short bullet points where helpful. ' +
          'Always cite exact Income Tax Act sections (e.g., 80C, 80CCD(2), 80D, 10(13A), 24(b), 87A, 111A, 112A). ' +
          'When answering based on the user snapshot, rely strictly on the computed numbers provided rather than inventing different totals. ' +
          'End complex personalized answers with a brief reminder to verify final filings with a Chartered Accountant or the Income Tax e-Filing portal.',
        input: `${contextSection}${historyText}\n\nQuestion: ${parsed.data.question}`,
      });

      const answer = interaction.output_text?.trim();
      if (!answer) {
        res.status(502).json({ error: 'Received an empty answer from the AI explainer.' });
        return;
      }

      res.json({ answer });
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Tax Saving Assistant running on http://localhost:${PORT}`);
  });
}

createApp().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
