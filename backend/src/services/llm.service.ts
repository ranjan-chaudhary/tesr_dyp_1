// backend/src/services/llm.service.ts
import axios from 'axios';

export interface LLMQuestion {
  id: string;
  type: 'multipleChoice' | 'trueFalse' | 'shortAnswer';
  question: string;
  options?: string[];
  correctAnswer: string;
  explanation?: string;
  difficulty: 'easy' | 'medium' | 'hard';
  marks: number;
}

export interface QuizGenerationRequest {
  studyMaterial: string;
  title: string;
  subject: string;
  class: string;
  difficulty: 'easy' | 'medium' | 'hard';
  numberOfQuestions: number;
  timer: number;
  questionTypes: {
    multipleChoice: boolean;
    trueFalse: boolean;
    shortAnswer: boolean;
  };
}

export class LLMService {
  private baseURL: string;

  constructor() {
    this.baseURL = 'https://openrouter.ai/api/v1';
    console.log('LLMService constructed — will read OPENROUTER_KEY at request time.');
  }

  async generateQuizFromContent(request: QuizGenerationRequest): Promise<LLMQuestion[]> {
    try {
      console.log('Starting quiz generation with LLM...');

      const apiKey = process.env.OPENROUTER_KEY || '';
      console.log('🔑 OPENROUTER_KEY present at request time:', !!apiKey ? 'YES' : 'NO');
      if (!apiKey) {
        throw new Error('LLM service error: Missing OPENROUTER_KEY environment variable');
      }

      const prompt = this.buildQuizPrompt(request);

      // Compose payload for the LLM (OpenRouter/chat-style)
      const payload = {
        model: process.env.OPENROUTER_MODEL || 'google/gemma-3-27b-it',
        messages: [
          {
            role: 'system',
            content:
              `You are an expert educational content creator specializing in quiz generation. ` +
              `Generate high-quality quiz questions based on study materials. ` +
              `Return ONLY valid JSON (an object with a "questions" array) and no additional text or markdown. ` +
              `Use only straight double quotes (").`
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.3,      // deterministic output
        max_tokens: Number(process.env.OPENROUTER_MAX_TOKENS || 1600),
        top_p: 1.0,
        n: 1,
        // response_format may be supported — keep it but don't rely on it
        response_format: { type: "json_object" }
      };

      const response = await axios.post(
        `${this.baseURL}/chat/completions`,
        payload,
        {
          headers: {
            'Authorization': `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
            'HTTP-Referer': 'http://localhost:3000',
            'X-Title': 'Quiz Management System'
          },
          timeout: 30000
        }
      );

      // Try to extract content in multiple ways depending on provider shape
      let content: string | undefined;
      try {
        // Common OpenAI-style path
        content = response.data?.choices?.[0]?.message?.content;
      } catch (e) {
        content = undefined;
      }
      if (!content) {
        // Some providers return JSON object directly in response.data
        if (response.data && typeof response.data === 'object') {
          // Try to find a top-level 'output' or 'result' or 'response' field
          if (response.data.output && typeof response.data.output === 'string') {
            content = response.data.output;
          } else if (response.data.result && typeof response.data.result === 'string') {
            content = response.data.result;
          } else if (response.data.response && typeof response.data.response === 'string') {
            content = response.data.response;
          } else {
            // fallback to stringify (we'll attempt to parse if it's actually JSON)
            content = JSON.stringify(response.data);
          }
        } else if (typeof response.data === 'string') {
          content = response.data;
        }
      }

      // Log truncated raw content for debugging (safe-length)
      console.log('LLM Response received, parsing...');
      console.log('LLM raw (truncated 2400 chars):', String(content).slice(0, 2400));

      return this.parseLLMResponse(content, request);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      console.error('LLM API Error:', message);

      if (axios.isAxiosError(error)) {
        const status = error.response?.status;
        const body = error.response?.data;
        console.error('LLM axios response status:', status);
        if (body) {
          try {
            console.error('LLM axios response body (truncated):', JSON.stringify(body).slice(0, 1200));
          } catch (_) {
            console.error('LLM axios response body (non-stringizable)');
          }
        }
        const axiosMsg =
          (body && (body as any)?.error?.message) ||
          (body && (body as any)?.message) ||
          error.message ||
          String(error);
        throw new Error(`LLM service error: ${axiosMsg}`);
      }

      throw new Error(`Failed to generate quiz questions from LLM service: ${message}`);
    }
  }

  private buildQuizPrompt(request: QuizGenerationRequest): string {
    const { studyMaterial, numberOfQuestions, difficulty, questionTypes, subject, class: classLevel } = request;

    const enabledQuestionTypes = Object.entries(questionTypes)
      .filter(([_, enabled]) => enabled)
      .map(([type]) => type);

    const questionTypesStr = enabledQuestionTypes.join(', ');

    const distribution = this.calculateQuestionDistribution(numberOfQuestions, enabledQuestionTypes.length || 1);

    return [
      `Generate a quiz for ${classLevel} students studying ${subject} with the following specifications:`,
      '',
      `STUDY MATERIAL CONTENT:`,
      `${studyMaterial}`,
      '',
      `QUIZ REQUIREMENTS:`,
      `- Total questions: ${numberOfQuestions}`,
      `- Difficulty level: ${difficulty}`,
      `- Question types: ${questionTypesStr}`,
      `- Question distribution: ${Object.entries(distribution).map(([type, count]) => `${type}: ${count}`).join(', ')}`,
      '',
      `INSTRUCTIONS:`,
      `1. Create questions that directly test understanding of the study material`,
      `2. Vary question complexity based on difficulty level`,
      `3. For multiple choice questions, provide 4 plausible options with one correct answer`,
      `4. For true/false questions, ensure statements are clearly true or false`,
      `5. For short answer questions, provide concise expected answers`,
      `6. Include brief explanations for answers where helpful`,
      `7. Assign appropriate marks: multiple choice (2 marks), true/false (1 mark), short answer (3-5 marks based on complexity)`,
      '',
      `OUTPUT FORMAT (JSON only):`,
      `Return a single JSON object with a "questions" array. EXACT schema example:`,
      `{
  "questions": [
    {
      "id": "q1",
      "type": "multipleChoice",
      "question": "What is the capital of France?",
      "options": ["London", "Berlin", "Paris", "Madrid"],
      "correctAnswer": "Paris",
      "explanation": "Paris is the capital and most populous city of France.",
      "difficulty": "easy",
      "marks": 2
    }
  ]
}`,
      '',
      `CRITICAL: Return ONLY the JSON object. Do NOT include any other text, no markdown fences, and no explanation. Use straight double quotes only ("), not curly quotes.`,
      ''
    ].join('\n');
  }

  private calculateQuestionDistribution(totalQuestions: number, typeCount: number): Record<string, number> {
    const safeTypeCount = Math.max(1, typeCount);
    const baseCount = Math.floor(totalQuestions / safeTypeCount);
    const remainder = totalQuestions % safeTypeCount;

    const distribution: Record<string, number> = {};
    const types = ['multipleChoice', 'trueFalse', 'shortAnswer'];

    types.forEach((type, index) => {
      distribution[type] = baseCount + (index < remainder ? 1 : 0);
    });

    return distribution;
  }

  private parseLLMResponse(content: string | undefined, request: QuizGenerationRequest): LLMQuestion[] {
    try {
      console.log('Parsing LLM response...');

      if (!content || typeof content !== 'string') {
        throw new Error('Empty or invalid LLM response content');
      }

      // 1) Try direct parse first (fast path)
      try {
        const direct = JSON.parse(content);
        return this.normalizeAndValidateQuestions(direct, request);
      } catch (err) {
        // continue to tolerant parsing
        console.warn('Direct JSON.parse failed, trying tolerant extraction:', (err as Error).message);
      }

      // 2) Sanitize common issues
      let text = content;

      // remove triple backticks and fences, possible "```json" or "```"
      text = text.replace(/```(?:json)?\s*/gi, '').replace(/\s*```/g, '');

      // Convert curly quotes to straight quotes
      text = text.replace(/[“”]/g, '"').replace(/[‘’]/g, "'");

      // Sometimes model wraps JSON in `Answer:` or additional text — extract largest JSON-looking block
      // Prefer array/object blocks; take the last block (they often append explanation after)
      const arrayMatches = text.match(/\[[\s\S]*\]/g);
      const objectMatches = text.match(/\{[\s\S]*\}/g);

      let candidate: string | undefined;
      if (arrayMatches && arrayMatches.length > 0) {
        // If the whole payload was an array (less likely since we expect object), take the last array
        candidate = arrayMatches[arrayMatches.length - 1];
      } else if (objectMatches && objectMatches.length > 0) {
        // prefer last object-looking block
        candidate = objectMatches[objectMatches.length - 1];
      }

      if (!candidate) {
        // No obvious JSON chunk — as last resort use entire text
        candidate = text;
      }

      // 3) Remove trailing commas before closing braces/brackets (common model issue)
      const cleaned = candidate
        .replace(/,\s*(\]|\})/g, '$1')   // remove trailing commas before ] or }
        .replace(/,\s*$/g, '');         // remove trailing comma at very end

      // 4) Robust parse attempt
      let parsed: any;
      try {
        parsed = JSON.parse(cleaned);
      } catch (err) {
        // parsing still failed — include candidate in error to help debugging
        const e = new Error(`Unable to parse cleaned JSON from LLM: ${(err as Error).message}`);
        (e as any).raw = content;
        (e as any).candidate = cleaned.slice(0, 5000); // limit size
        throw e;
      }

      return this.normalizeAndValidateQuestions(parsed, request);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      console.error('Error parsing LLM response:', message);
      // If we attached debug fields, log them too (but truncated)
      if ((error as any)?.candidate) {
        console.error('Candidate JSON (truncated):', String((error as any).candidate).slice(0, 2000));
      } else {
        console.error('Raw LLM text (truncated):', String(content).slice(0, 2000));
      }
      throw new Error(`Failed to parse quiz questions from LLM response: ${message}`);
    }
  }

  private normalizeAndValidateQuestions(parsed: any, request: QuizGenerationRequest): LLMQuestion[] {
    // parsed may be: { questions: [...] } or directly an array [...]
    let questionsArray: any[] | undefined;

    if (parsed && Array.isArray(parsed)) {
      // If LLM returned an array directly: treat it as questions array
      questionsArray = parsed;
    } else if (parsed && typeof parsed === 'object' && Array.isArray(parsed.questions)) {
      questionsArray = parsed.questions;
    } else {
      throw new Error('Invalid response format: missing questions array');
    }

    if (!Array.isArray(questionsArray)) {
      throw new Error('Invalid response format: questions is not an array');
    }

    const questions: LLMQuestion[] = questionsArray.map((q: any, index: number) => {
      if (!q || typeof q !== 'object') {
        throw new Error(`Invalid question at index ${index}: not an object`);
      }
      if (!q.question) {
        throw new Error(`Invalid question at index ${index}: missing "question" field`);
      }
      if (q.correctAnswer === undefined || q.correctAnswer === null) {
        throw new Error(`Invalid question at index ${index}: missing "correctAnswer"`);
      }

      const type = (q.type as any) || 'multipleChoice';

      // normalize options: ensure array for multipleChoice
      let options: string[] = [];
      if (type === 'multipleChoice') {
        if (Array.isArray(q.options)) {
          options = q.options.map((opt: any) => String(opt));
        } else if (typeof q.options === 'string') {
          // sometimes models send a single string with separators — split heuristically
          options = q.options
          .split(/\r?\n|;|\|/)
          .map((s: string) => s.trim())
          .filter(Boolean);
        } else {
          options = [];
        }
      }

      const difficulty = (q.difficulty as any) || request.difficulty || 'medium';
      const marks = typeof q.marks === 'number' ? q.marks : this.calculateMarks(type);

      return {
        id: q.id || `q_${Date.now()}_${index}`,
        type: type as 'multipleChoice' | 'trueFalse' | 'shortAnswer',
        question: String(q.question),
        options,
        correctAnswer: String(q.correctAnswer),
        explanation: q.explanation ? String(q.explanation) : '',
        difficulty: difficulty as 'easy' | 'medium' | 'hard',
        marks
      };
    });

    console.log(`Successfully parsed ${questions.length} questions`);
    return questions;
  }

  private calculateMarks(questionType: string): number {
    switch (questionType) {
      case 'multipleChoice': return 2;
      case 'trueFalse': return 1;
      case 'shortAnswer': return 3;
      default: return 2;
    }
  }
}

export const llmService = new LLMService();
