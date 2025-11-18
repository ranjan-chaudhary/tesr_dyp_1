"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.quizService = exports.QuizService = void 0;
// backend/src/services/quiz.service.ts
const llm_service_1 = require("./llm.service");
const prisma_1 = require("../db/prisma");
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const llmParser_1 = require("../utils/llmParser");
const p = prisma_1.prisma;
const LLM_LOG_DIR = path_1.default.join(__dirname, '..', '..', 'logs');
if (!fs_1.default.existsSync(LLM_LOG_DIR))
    fs_1.default.mkdirSync(LLM_LOG_DIR, { recursive: true });
class QuizService {
    generateFallbackQuestions(request) {
        const { subject, class: classLevel, difficulty, numberOfQuestions } = request;
        const questions = [];
        const numQuestions = Math.min(numberOfQuestions || 10, 20);
        // Generate questions based on subject and class
        for (let i = 1; i <= numQuestions; i++) {
            const questionNumber = i;
            const isMultipleChoice = Math.random() > 0.3; // 70% multiple choice, 30% true/false
            if (isMultipleChoice) {
                questions.push({
                    id: `q${questionNumber}`,
                    type: 'multipleChoice',
                    question: this.generateMultipleChoiceQuestion(subject, classLevel, difficulty, questionNumber),
                    options: this.generateOptions(subject, classLevel),
                    correctAnswer: this.generateCorrectAnswer(),
                    marks: 1,
                    difficulty: difficulty,
                    explanation: `This question tests your understanding of ${subject} concepts at ${classLevel} level.`
                });
            }
            else {
                questions.push({
                    id: `q${questionNumber}`,
                    type: 'trueFalse',
                    question: this.generateTrueFalseQuestion(subject, classLevel, difficulty, questionNumber),
                    correctAnswer: Math.random() > 0.5 ? 'True' : 'False',
                    marks: 1,
                    difficulty: difficulty,
                    explanation: `This statement tests your knowledge of ${subject} fundamentals.`
                });
            }
        }
        return questions;
    }
    generateMultipleChoiceQuestion(subject, classLevel, difficulty, questionNumber) {
        const topics = {
            'Physics': ['Force and Motion', 'Energy', 'Waves', 'Electricity', 'Magnetism', 'Thermodynamics'],
            'Chemistry': ['Atomic Structure', 'Chemical Bonds', 'Reactions', 'Acids and Bases', 'Organic Chemistry'],
            'Mathematics': ['Algebra', 'Geometry', 'Trigonometry', 'Calculus', 'Statistics'],
            'Biology': ['Cell Biology', 'Genetics', 'Ecology', 'Human Body', 'Evolution']
        };
        const subjectTopics = topics[subject] || ['General Concepts'];
        const topic = subjectTopics[Math.floor(Math.random() * subjectTopics.length)];
        const questionTemplates = [
            `What is the primary concept behind ${topic} in ${subject}?`,
            `Which of the following best describes ${topic}?`,
            `In ${subject}, what is the main principle of ${topic}?`,
            `What happens when we apply ${topic} concepts?`,
            `Which statement correctly explains ${topic}?`
        ];
        return questionTemplates[Math.floor(Math.random() * questionTemplates.length)];
    }
    generateTrueFalseQuestion(subject, classLevel, difficulty, questionNumber) {
        const statements = [
            `${subject} is a fundamental science that studies natural phenomena.`,
            `The principles of ${subject} apply to everyday life situations.`,
            `${subject} concepts are important for understanding the world around us.`,
            `Students in ${classLevel} should have a good understanding of ${subject}.`,
            `${subject} helps us solve real-world problems.`
        ];
        return statements[Math.floor(Math.random() * statements.length)];
    }
    generateOptions(subject, classLevel) {
        const baseOptions = [
            'It involves complex mathematical calculations',
            'It follows specific scientific principles',
            'It requires advanced laboratory equipment',
            'It depends on environmental conditions'
        ];
        // Shuffle and return 4 options
        return baseOptions.sort(() => Math.random() - 0.5);
    }
    generateCorrectAnswer() {
        const answers = ['A', 'B', 'C', 'D'];
        return answers[Math.floor(Math.random() * answers.length)];
    }
    async generateQuizFromNotes(teacherId, request) {
        try {
            console.log(`Generating quiz for teacher ${teacherId}...`);
            console.log('Request data:', request);
            const promptBase = request.studyMaterial ||
                (request.materialTitle
                    ? `Generate a quiz based on the study material: "${request.materialTitle}"\nSubject: ${request.subject}\nClass: ${request.class}\nDifficulty: ${request.difficulty}`
                    : `Generate a quiz on "${request.subject}" for class ${request.class}, difficulty ${request.difficulty}.`);
            const callLLM = async (reqForLLM) => {
                try {
                    const out = await llm_service_1.llmService.generateQuizFromContent(reqForLLM);
                    return out;
                }
                catch (error) {
                    console.log('LLM service failed, using fallback question generator...');
                    return this.generateFallbackQuestions(reqForLLM);
                }
            };
            const llmReq1 = {
                ...request,
                studyMaterial: promptBase,
            };
            let llmOut1 = null;
            try {
                llmOut1 = await callLLM(llmReq1);
            }
            catch (err) {
                console.error('LLM call failed on attempt 1:', err);
                if (err && typeof err === 'object' && err.raw) {
                    llmOut1 = err.raw;
                }
                else {
                    throw err;
                }
            }
            try {
                if (typeof llmOut1 === 'string') {
                    const fname = path_1.default.join(LLM_LOG_DIR, `llm_raw_${Date.now()}_attempt1.txt`);
                    fs_1.default.writeFileSync(fname, llmOut1, 'utf8');
                }
            }
            catch (e) {
                console.warn('Failed to write LLM log attempt1:', e.message);
            }
            let questions = null;
            let rawForPreview = null;
            if (Array.isArray(llmOut1)) {
                questions = llmOut1;
            }
            else if (typeof llmOut1 === 'string') {
                rawForPreview = llmOut1;
                const parsed1 = (0, llmParser_1.tryParseLLMResponse)(llmOut1);
                if (parsed1.valid && parsed1.parsed) {
                    const parsedObj = parsed1.parsed;
                    questions = Array.isArray(parsedObj.questions)
                        ? parsedObj.questions
                        : Array.isArray(parsedObj)
                            ? parsedObj
                            : null;
                }
            }
            if (!questions || questions.length === 0) {
                console.log('LLM output did not parse into questions on attempt 1. Retrying once with strict instruction...');
                const retryPrompt = `${promptBase}\n\nIMPORTANT: Your previous output was not valid JSON. Reply ONLY with valid JSON matching the schema: {"questions":[{ "id":"q1","type":"multipleChoice","difficulty":"medium","question":"text","options":["A","B","C","D"],"answer":"A","marks":1}]}. No extra text.`;
                const llmReq2 = {
                    ...request,
                    studyMaterial: retryPrompt,
                };
                let llmOut2 = null;
                try {
                    llmOut2 = await callLLM(llmReq2);
                }
                catch (err2) {
                    console.error('LLM call failed on attempt 2:', err2);
                    if (err2 && typeof err2 === 'object' && err2.raw) {
                        llmOut2 = err2.raw;
                    }
                    else {
                        const errAny = new Error('LLM generation failed on retry');
                        errAny.previewRaw = rawForPreview;
                        throw errAny;
                    }
                }
                try {
                    if (typeof llmOut2 === 'string') {
                        const fname2 = path_1.default.join(LLM_LOG_DIR, `llm_raw_${Date.now()}_attempt2.txt`);
                        fs_1.default.writeFileSync(fname2, llmOut2, 'utf8');
                    }
                }
                catch (e) {
                    console.warn('Failed to write LLM log attempt2:', e.message);
                }
                if (Array.isArray(llmOut2)) {
                    questions = llmOut2;
                }
                else if (typeof llmOut2 === 'string') {
                    rawForPreview = llmOut2;
                    const parsed2 = (0, llmParser_1.tryParseLLMResponse)(llmOut2);
                    if (parsed2.valid && parsed2.parsed) {
                        const parsedObj = parsed2.parsed;
                        questions = Array.isArray(parsedObj.questions)
                            ? parsedObj.questions
                            : Array.isArray(parsedObj)
                                ? parsedObj
                                : null;
                    }
                }
            }
            if (!questions || questions.length === 0) {
                const err = new Error('Failed to parse quiz questions from LLM response');
                err.previewRaw = rawForPreview;
                throw err;
            }
            console.log(`Generated ${questions.length} questions, saving to database...`);
            const mappedQuestions = (questions || []).map((q) => ({
                id: q.id ?? undefined,
                type: q.type,
                question: q.question,
                options: q.options ?? null,
                correctAnswer: q.answer ?? q.correctAnswer ?? null,
                marks: Number(q.marks ?? 1),
                difficulty: q.difficulty ?? request.difficulty,
                explanation: q.explanation ?? null,
            }));
            // Build data object for Prisma. Store questions as JSON since schema defines questions: Json
            const data = {
                title: request.title,
                subject: request.subject,
                class: request.class,
                difficulty: request.difficulty,
                timer: request.timer,
                numberOfQuestions: request.numberOfQuestions,
                questions: mappedQuestions, // Prisma Json column — pass array/object directly
                status: 'generated', // valid enum value per schema (generated|published|archived)
                teacherId,
                startDateTime: request.startDateTime ? new Date(request.startDateTime) : null,
                endDateTime: request.endDateTime ? new Date(request.endDateTime) : null,
            };
            if (request.materialId)
                data.materialId = request.materialId;
            // Create quiz in DB. Include material + teacher (with user) + submissions counts as needed
            const quiz = await p.quiz.create({
                data,
                include: {
                    material: true,
                    teacher: {
                        include: { user: true },
                    },
                    _count: { select: { submissions: true } },
                },
            });
            console.log('Quiz created successfully:', quiz.id);
            return {
                id: quiz.id,
                title: quiz.title,
                subject: quiz.subject,
                class: quiz.class,
                difficulty: quiz.difficulty,
                timer: quiz.timer,
                numberOfQuestions: quiz.numberOfQuestions,
                questions: mappedQuestions,
                teacherId: quiz.teacherId,
                materialId: quiz.materialId ?? null,
                materialTitle: quiz.material?.title || request.materialTitle || '',
                status: quiz.status,
                startDateTime: quiz.startDateTime ?? null,
                endDateTime: quiz.endDateTime ?? null,
                createdAt: quiz.createdAt,
            };
        }
        catch (error) {
            if (error && typeof error === 'object' && error.previewRaw) {
                console.error('Quiz generation error (with preview):', error.message);
                throw error;
            }
            const message = error instanceof Error ? error.message : String(error);
            console.error('Quiz generation error:', message);
            throw new Error(`Failed to generate quiz: ${message}`);
        }
    }
    // publish/unpublish etc. left as-is - minor casts to keep TS happy
    async publishQuiz(quizId, teacherId) {
        try {
            // First, check if the quiz exists and get its current teacherId
            const quiz = await p.quiz.findUnique({
                where: { id: quizId },
                select: { id: true, teacherId: true, status: true, title: true }
            });
            if (!quiz) {
                throw new Error('Quiz not found');
            }
            console.log(`[publishQuiz] Quiz found: ${quiz.id}, current teacherId: ${quiz.teacherId}, requested teacherId: ${teacherId}, status: ${quiz.status}`);
            // If teacherId doesn't match, update it to the correct one
            if (quiz.teacherId !== teacherId) {
                console.log(`[publishQuiz] TeacherId mismatch detected. Updating quiz ${quizId} from teacherId ${quiz.teacherId} to ${teacherId}`);
                await p.quiz.update({
                    where: { id: quizId },
                    data: { teacherId }
                });
            }
            // Now publish the quiz (only 'generated' status can be published)
            const result = await p.quiz.updateMany({
                where: {
                    id: quizId,
                    teacherId,
                    // Only allow publishing from 'generated' status (valid enum values: generated|published|archived)
                    status: 'generated',
                },
                data: {
                    status: 'published',
                    publishedAt: new Date(),
                },
            });
            if (!result || result.count === 0) {
                // Check current status to provide better error message
                const currentQuiz = await p.quiz.findUnique({
                    where: { id: quizId },
                    select: { status: true }
                });
                throw new Error(`Quiz cannot be published. Current status: ${currentQuiz?.status || 'unknown'}. Expected: 'generated'. Valid statuses are: generated, published, archived`);
            }
            console.log(`[publishQuiz] Successfully published quiz ${quizId}`);
        }
        catch (error) {
            const message = error instanceof Error ? error.message : String(error);
            console.error(`[publishQuiz] Error publishing quiz ${quizId}:`, message);
            throw new Error(`Failed to publish quiz: ${message}`);
        }
    }
    async unpublishQuiz(quizId, teacherId) {
        try {
            const result = await p.quiz.updateMany({
                where: {
                    id: quizId,
                    teacherId,
                    status: 'published',
                },
                data: {
                    status: 'generated',
                    publishedAt: null,
                },
            });
            if (!result || result.count === 0) {
                throw new Error('Quiz not found, not published, or access denied');
            }
        }
        catch (error) {
            const message = error instanceof Error ? error.message : String(error);
            throw new Error(`Failed to unpublish quiz: ${message}`);
        }
    }
    async updateQuizStatus(quizId, teacherId, status) {
        try {
            const result = await p.quiz.updateMany({
                where: {
                    id: quizId,
                    teacherId,
                },
                data: {
                    status,
                },
            });
            if (!result || result.count === 0) {
                throw new Error('Quiz not found or access denied');
            }
        }
        catch (error) {
            const message = error instanceof Error ? error.message : String(error);
            throw new Error(`Failed to update quiz status: ${message}`);
        }
    }
    async archiveQuiz(quizId, teacherId) {
        try {
            const result = await p.quiz.updateMany({
                where: {
                    id: quizId,
                    teacherId,
                },
                data: {
                    status: 'archived',
                },
            });
            if (!result || result.count === 0) {
                throw new Error('Quiz not found or access denied');
            }
        }
        catch (error) {
            const message = error instanceof Error ? error.message : String(error);
            throw new Error(`Failed to archive quiz: ${message}`);
        }
    }
    async getTeacherQuizzes(teacherId) {
        try {
            console.log(`[getTeacherQuizzes] Fetching quizzes for teacherId: ${teacherId}`);
            // Get the teacher record to find the userId
            const teacher = await p.teacher.findUnique({
                where: { id: teacherId },
                select: { userId: true, id: true }
            });
            if (!teacher) {
                console.warn(`[getTeacherQuizzes] Teacher not found for teacherId: ${teacherId}`);
                return [];
            }
            console.log(`[getTeacherQuizzes] Teacher found: id=${teacher.id}, userId=${teacher.userId}`);
            // First, get all quizzes for this teacherId
            let quizzes = await p.quiz.findMany({
                where: { teacherId },
                include: {
                    material: true,
                    _count: { select: { submissions: true } },
                },
                orderBy: { createdAt: 'desc' },
            });
            console.log(`[getTeacherQuizzes] Found ${quizzes.length} quizzes with matching teacherId`);
            // Also fetch quizzes by finding all teacher records with the same userId
            // This catches quizzes that might have been created with a different teacherId
            // but belong to the same user (shouldn't happen due to unique constraint, but handle it anyway)
            const allTeachersForUser = await p.teacher.findMany({
                where: { userId: teacher.userId },
                select: { id: true }
            });
            const allTeacherIds = allTeachersForUser.map(t => t.id);
            console.log(`[getTeacherQuizzes] All teacherIds for userId ${teacher.userId}:`, allTeacherIds);
            // Find quizzes for any other teacherIds (excluding the current one)
            const otherTeacherIds = allTeacherIds.filter(id => id !== teacherId);
            let quizzesByUserId = [];
            if (otherTeacherIds.length > 0) {
                console.log(`[getTeacherQuizzes] Searching for quizzes with other teacherIds:`, otherTeacherIds);
                quizzesByUserId = await p.quiz.findMany({
                    where: {
                        teacherId: { in: otherTeacherIds }
                    },
                    include: {
                        material: true,
                        _count: { select: { submissions: true } },
                    },
                    orderBy: { createdAt: 'desc' },
                });
                console.log(`[getTeacherQuizzes] Found ${quizzesByUserId.length} quizzes by other teacherIds`);
            }
            // Also try the relation-based query as a fallback to catch any edge cases
            try {
                const quizzesByRelation = await p.quiz.findMany({
                    where: {
                        teacher: {
                            userId: teacher.userId
                        },
                        teacherId: { notIn: allTeacherIds } // Exclude quizzes we already found
                    },
                    include: {
                        material: true,
                        _count: { select: { submissions: true } },
                    },
                    orderBy: { createdAt: 'desc' },
                });
                if (quizzesByRelation.length > 0) {
                    console.log(`[getTeacherQuizzes] Found ${quizzesByRelation.length} additional quizzes via relation query`);
                    quizzesByUserId = [...quizzesByUserId, ...quizzesByRelation];
                }
            }
            catch (relationError) {
                console.warn(`[getTeacherQuizzes] Relation query failed (non-critical):`, relationError);
            }
            // As a last resort, get ALL quizzes and filter by teacher.userId in memory
            // This is less efficient but ensures we don't miss any quizzes
            if (quizzes.length === 0 && quizzesByUserId.length === 0) {
                console.log(`[getTeacherQuizzes] No quizzes found via direct queries, trying comprehensive search...`);
                try {
                    const allQuizzes = await p.quiz.findMany({
                        include: {
                            material: true,
                            teacher: {
                                select: { userId: true, id: true }
                            },
                            _count: { select: { submissions: true } },
                        },
                        orderBy: { createdAt: 'desc' },
                    });
                    const matchingQuizzes = allQuizzes.filter((q) => {
                        return q.teacher && q.teacher.userId === teacher.userId;
                    });
                    if (matchingQuizzes.length > 0) {
                        console.log(`[getTeacherQuizzes] Found ${matchingQuizzes.length} quizzes via comprehensive search`);
                        quizzesByUserId = matchingQuizzes.map((q) => {
                            const { teacher: _, ...quizWithoutTeacher } = q;
                            return {
                                ...quizWithoutTeacher,
                                material: q.material,
                                _count: q._count
                            };
                        });
                    }
                }
                catch (comprehensiveError) {
                    console.warn(`[getTeacherQuizzes] Comprehensive search failed:`, comprehensiveError);
                }
            }
            // Update any mismatched quizzes to use the correct teacherId
            if (quizzesByUserId.length > 0) {
                console.log(`[getTeacherQuizzes] Updating ${quizzesByUserId.length} quizzes to use correct teacherId...`);
                for (const quiz of quizzesByUserId) {
                    console.log(`[getTeacherQuizzes] Updating quiz ${quiz.id} from teacherId ${quiz.teacherId} to ${teacherId}`);
                    try {
                        await p.quiz.update({
                            where: { id: quiz.id },
                            data: { teacherId }
                        });
                    }
                    catch (updateError) {
                        console.error(`[getTeacherQuizzes] Failed to update quiz ${quiz.id}:`, updateError);
                        // Continue with other quizzes even if one fails
                    }
                }
            }
            // Combine all quizzes and remove duplicates
            const allQuizzes = [...quizzes, ...quizzesByUserId];
            const uniqueQuizzes = Array.from(new Map(allQuizzes.map(q => [q.id, q])).values()).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
            console.log(`[getTeacherQuizzes] Returning ${uniqueQuizzes.length} unique quizzes`);
            return uniqueQuizzes;
        }
        catch (error) {
            console.error('Error fetching teacher quizzes:', error);
            throw error;
        }
    }
    async getAllQuizzes() {
        try {
            const quizzes = await p.quiz.findMany({
                include: {
                    material: true,
                    teacher: {
                        include: { user: true },
                    },
                    _count: { select: { submissions: true } },
                },
                orderBy: { createdAt: 'desc' },
            });
            return quizzes;
        }
        catch (error) {
            console.error('Error fetching all quizzes:', error);
            throw error;
        }
    }
    async getQuizById(quizId, teacherId) {
        const where = { id: quizId };
        if (teacherId)
            where.teacherId = teacherId;
        return await p.quiz.findFirst({
            where,
            include: {
                material: true,
                teacher: { include: { user: true } },
                submissions: {
                    include: {
                        student: {
                            include: { user: true },
                        },
                    },
                },
            },
        });
    }
    async extractTextFromMaterial(material) {
        try {
            const filePath = path_1.default.join(__dirname, '../../uploads', material.fileUrl || material.fileName || '');
            if (!filePath || !fs_1.default.existsSync(filePath)) {
                console.warn(`File not found: ${filePath}`);
                return this.getFallbackContent(material);
            }
            const fileExtension = path_1.default.extname(material.fileName || material.fileUrl || '').toLowerCase();
            switch (fileExtension) {
                case '.txt':
                    return fs_1.default.readFileSync(filePath, 'utf-8');
                case '.pdf':
                    return `PDF Content: ${material.title}\nSubject: ${material.subject}\nDescription: ${material.description}\n\n[PDF text extraction would be implemented here with pdf-parse library]`;
                case '.docx':
                    return `DOCX Content: ${material.title}\nSubject: ${material.subject}\nDescription: ${material.description}\n\n[DOCX text extraction would be implemented here with mammoth library]`;
                default:
                    return this.getFallbackContent(material);
            }
        }
        catch (error) {
            const message = error instanceof Error ? error.message : String(error);
            console.error('Error extracting text from material:', message);
            return this.getFallbackContent(material);
        }
    }
    getFallbackContent(material) {
        return `
Study Material: ${material.title}
Subject: ${material.subject}
Description: ${material.description || 'No description provided'}
Uploaded by: ${material?.teacher?.user?.name || 'Unknown'}
File: ${material.fileName || material.fileUrl || 'Unknown'}

[Note: Full text extraction from ${material.fileName || material.fileUrl || 'file'} would provide more detailed content for quiz generation]
    `.trim();
    }
}
exports.QuizService = QuizService;
exports.quizService = new QuizService();
