"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.tryParseLLMResponse = tryParseLLMResponse;
// backend/src/utils/llmParser.ts
const json5_1 = __importDefault(require("json5"));
const ajv_1 = __importDefault(require("ajv"));
const ajv = new ajv_1.default({ allErrors: true, strict: false });
/**
 * JSON schema that accepts either:
 * - an object with a "questions" array, or
 * - a top-level array of question objects
 *
 * Each question may include either "correctAnswer" or "answer" (we accept both).
 */
const questionItemSchema = {
    type: 'object',
    properties: {
        id: { type: 'string' },
        type: { type: 'string', enum: ['multipleChoice', 'trueFalse', 'shortAnswer'] },
        difficulty: { type: 'string', enum: ['easy', 'medium', 'hard'] },
        question: { type: 'string' },
        options: { type: 'array', items: { type: 'string' } },
        correctAnswer: { type: ['string', 'number', 'boolean'] },
        answer: { type: ['string', 'number', 'boolean'] }, // some LLM outputs use "answer"
        marks: { type: 'number' },
        explanation: { type: 'string' },
    },
    required: ['question']
};
const rootSchema = {
    oneOf: [
        {
            type: 'object',
            properties: {
                questions: {
                    type: 'array',
                    items: questionItemSchema
                }
            },
            required: ['questions'],
            additionalProperties: true
        },
        {
            type: 'array',
            items: questionItemSchema
        }
    ]
};
const validate = ajv.compile(rootSchema);
/**
 * tryParseLLMResponse
 * Attempts to parse an LLM text response into JSON, trying multiple strategies:
 * 1) Strict JSON.parse
 * 2) Extract a JSON-like substring (largest {...} or [...] block) and JSON5.parse
 * 3) Heuristic sanitization (remove fences, convert curly quotes, remove trailing commas,
 *    quote unquoted keys, convert single quotes to double) and JSON.parse
 *
 * The function returns a ParseResult object containing:
 * - parsed: the parsed JSON (either the exact parsed value or a normalized object/array)
 * - source: which method succeeded
 * - valid: whether the parsed object passed schema validation
 * - validationErrors: ajv errors if validation failed
 * - raw: the (possibly truncated) raw string that was parsed
 */
function tryParseLLMResponse(raw) {
    if (typeof raw !== 'string') {
        return { parsed: null, source: 'raw', valid: false, validationErrors: null, raw: String(raw) };
    }
    // helper to run validation and normalize the parsed output to an object with { questions: [...] }
    const validateAndNormalize = (parsed, source) => {
        const ok = validate(parsed);
        // normalize: if top-level array, return as { questions: parsedArray } for convenience
        if (Array.isArray(parsed)) {
            const normalized = { questions: parsed };
            return { parsed: normalized, source, valid: ok, validationErrors: ok ? null : validate.errors ?? null, raw: raw.slice(0, 20000) };
        }
        // if object with questions, ok as-is
        if (parsed && typeof parsed === 'object' && Array.isArray(parsed.questions)) {
            return { parsed, source, valid: ok, validationErrors: ok ? null : validate.errors ?? null, raw: raw.slice(0, 20000) };
        }
        // fallback: return parsed as-is but still report validation result
        return { parsed, source, valid: ok, validationErrors: ok ? null : validate.errors ?? null, raw: raw.slice(0, 20000) };
    };
    // 1) Strict JSON.parse (fast path)
    try {
        const parsed = JSON.parse(raw);
        return validateAndNormalize(parsed, 'json');
    }
    catch {
        // continue to next strategy
    }
    // 2) Extract probable JSON substring (largest [] or {} block)
    const stripFences = (s) => s
        .replace(/```(?:json)?\s*/gi, '') // remove triple backticks
        .replace(/\s*```/g, '')
        .replace(/<pre[^>]*>/gi, '')
        .replace(/<\/pre>/gi, '')
        .trim();
    const trimmed = stripFences(raw);
    // find last JSON-like bracket block (prefer arrays then objects)
    const arrayMatches = Array.from(trimmed.matchAll(/\[[\s\S]*?\]/g)).map((m) => m[0]);
    const objectMatches = Array.from(trimmed.matchAll(/\{[\s\S]*?\}/g)).map((m) => m[0]);
    // Candidate selection: prefer the last array match, else last object match, else whole trimmed text
    let candidate = '';
    if (arrayMatches.length > 0) {
        candidate = arrayMatches[arrayMatches.length - 1];
    }
    else if (objectMatches.length > 0) {
        candidate = objectMatches[objectMatches.length - 1];
    }
    else {
        candidate = trimmed;
    }
    // 2a) Try JSON5.parse on the candidate (accepts trailing commas, single quotes, etc.)
    try {
        const parsed = json5_1.default.parse(candidate);
        return validateAndNormalize(parsed, 'json5');
    }
    catch {
        // continue
    }
    // 3) Heuristic sanitization
    try {
        let sanitized = candidate;
        // convert curly quotes to straight
        sanitized = sanitized.replace(/[“”]/g, '"').replace(/[‘’]/g, '\'');
        // remove common trailing text like "Done.", "That's all.", etc. (heuristic)
        sanitized = sanitized.replace(/\n?[\s\S]*?(Done\.?|That's all\.?|End of output\.?)$/i, (m) => {
            // if the whole string matches, keep it; otherwise strip only trailing phrases
            return m;
        });
        // remove trailing commas before closing brackets/braces
        sanitized = sanitized.replace(/,(\s*[}\]])/g, '$1');
        // quote unquoted object keys: converts { key: -> { "key":
        // Note: this is a heuristic and may incorrectly transform some content; keep it conservative.
        sanitized = sanitized.replace(/([{,]\s*)([A-Za-z0-9_@$-]+)\s*:/g, '$1"$2":');
        // convert single-quoted strings to double-quoted strings, escaping internal double quotes
        sanitized = sanitized.replace(/'([^'\\]*(\\.[^'\\]*)*)'/g, (_m, g1) => {
            const inner = String(g1).replace(/"/g, '\\"');
            return `"${inner}"`;
        });
        // remove any leading non-json text up to first { or [
        const firstBracketIdx = sanitized.search(/[\{\[]/);
        if (firstBracketIdx > 0) {
            sanitized = sanitized.slice(firstBracketIdx);
        }
        // final cleanup: remove unicode zero-width spaces, BOMs
        sanitized = sanitized.replace(/[\u200B-\u200D\uFEFF]/g, '');
        // attempt parse
        const parsed = JSON.parse(sanitized);
        return validateAndNormalize(parsed, 'sanitized');
    }
    catch {
        // fall-through to final fallback
    }
    // 4) Last-resort: return raw candidate as not parsed and invalid
    return { parsed: null, source: 'raw', valid: false, validationErrors: null, raw: candidate.slice(0, 20000) };
}
