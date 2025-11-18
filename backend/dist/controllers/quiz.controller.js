"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.quizController = exports.QuizController = void 0;
const quiz_service_1 = require("../services/quiz.service");
const prisma_1 = require("../db/prisma");
const llmParser_1 = require("../utils/llmParser");
const logger_1 = require("../utils/logger");
class QuizController {
    // Generate quiz from notes (material optional)
    async generateFromNotes(req, res) {
        try {
            logger_1.logger.info("[generateFromNotes] incoming request");
            logger_1.logger.debug && logger_1.logger.debug({ body: req.body });
            const authedUserId = req.user?.id;
            if (!authedUserId) {
                return res.status(401).json({ success: false, message: "Unauthorized" });
            }
            // Check if user exists first
            const user = await prisma_1.prisma.user.findUnique({ where: { id: authedUserId } });
            console.log("[generateFromNotes] User exists:", !!user);
            console.log("[generateFromNotes] User role from DB:", user?.role);
            // Map User -> Teacher (Quiz.teacherId references Teacher.id)
            // Use upsert to ensure we always use the same teacher record
            // Allow both TEACHER and ADMIN roles to generate quizzes
            const userRole = user?.role?.toUpperCase();
            if (userRole !== 'TEACHER' && userRole !== 'ADMIN') {
                return res.status(403).json({ success: false, message: "Only teachers and admins can generate quizzes" });
            }
            // Always use upsert to ensure we get the same teacher record
            let teacher;
            try {
                teacher = await prisma_1.prisma.teacher.upsert({
                    where: { userId: authedUserId },
                    update: {
                        // Update name/email if they've changed
                        name: user.name || undefined,
                        email: user.email || undefined,
                    },
                    create: {
                        userId: authedUserId,
                        name: user.name || 'Teacher',
                        email: user.email || '',
                        department: 'General', // Default department
                    },
                });
                console.log("[generateFromNotes] Teacher record ID:", teacher.id);
            }
            catch (upsertError) {
                // If upsert fails (e.g., no unique constraint), try findFirst as fallback
                console.log("[generateFromNotes] Upsert failed, trying findFirst:", upsertError?.message);
                teacher = await prisma_1.prisma.teacher.findFirst({
                    where: { userId: authedUserId },
                });
                if (!teacher) {
                    console.log("[generateFromNotes] No teacher record found, creating new one");
                    teacher = await prisma_1.prisma.teacher.create({
                        data: {
                            userId: authedUserId,
                            name: user.name || 'Teacher',
                            email: user.email || '',
                            department: 'General',
                        },
                    });
                }
                console.log("[generateFromNotes] Teacher record ID (fallback):", teacher.id);
            }
            let { title, subject, class: classLevel, difficulty, timer, numberOfQuestions, questionTypes, studyMaterial, materialId, materialTitle, startDateTime, endDateTime, notesId, studyMaterialId, } = req.body;
            // Default/normalize optional fields to reduce client-side 400s
            subject = subject || 'General';
            classLevel = classLevel || '10A';
            difficulty = difficulty || 'medium';
            timer = Number.isFinite(Number(timer)) ? Number(timer) : 30;
            numberOfQuestions = Number.isFinite(Number(numberOfQuestions)) ? Number(numberOfQuestions) : 10;
            questionTypes = questionTypes || { multipleChoice: true, trueFalse: true, shortAnswer: false };
            if (!startDateTime || !endDateTime) {
                const now = new Date();
                const start = new Date(now.getTime() + 60 * 60 * 1000); // +1h from now
                const end = new Date(start.getTime() + 60 * 60 * 1000); // +2h from now
                startDateTime = start.toISOString();
                endDateTime = end.toISOString();
            }
            const rawFinalMaterialId = notesId || materialId || studyMaterialId || null;
            const finalMaterialId = rawFinalMaterialId ? String(rawFinalMaterialId).trim() : null;
            // Title is the only strongly required field; if missing, derive a default
            if (!title || String(title).trim().length === 0) {
                title = materialTitle || 'Auto Quiz';
            }
            // startDateTime/endDateTime ensured above
            let startDate = new Date(startDateTime);
            let endDate = new Date(endDateTime);
            // Coerce invalid dates to now+1h and +2h
            if (isNaN(startDate.getTime())) {
                startDate = new Date(Date.now() + 60 * 60 * 1000);
                startDateTime = startDate.toISOString();
            }
            if (isNaN(endDate.getTime())) {
                endDate = new Date(startDate.getTime() + 60 * 60 * 1000);
                endDateTime = endDate.toISOString();
            }
            // Ensure end is after start by at least 30 minutes
            if (endDate <= startDate) {
                endDate = new Date(startDate.getTime() + 30 * 60 * 1000);
                endDateTime = endDate.toISOString();
            }
            let resolvedMaterial = null;
            if (finalMaterialId) {
                try {
                    resolvedMaterial = await prisma_1.prisma.studyMaterial.findUnique({
                        where: { id: finalMaterialId },
                    });
                }
                catch (err) {
                    const msg = err instanceof Error ? err.message : String(err);
                    logger_1.logger.warn("[generateFromNotes] error looking up studyMaterial", { message: msg });
                    resolvedMaterial = null;
                }
                if (!resolvedMaterial) {
                    logger_1.logger.warn("[generateFromNotes] Study material not found, continuing without material", {
                        materialId: finalMaterialId
                    });
                    // Don't fail the request if material is not found, just continue without it
                }
                else if (resolvedMaterial.teacherId !== teacher.id) {
                    return res.status(403).json({
                        success: false,
                        message: "Study material does not belong to authenticated teacher",
                    });
                }
            }
            const quizPayload = {
                title,
                subject,
                class: classLevel,
                difficulty: difficulty || "medium",
                timer: timer ?? 30,
                numberOfQuestions: numberOfQuestions ?? 10,
                questionTypes: questionTypes ?? { multipleChoice: true, trueFalse: true, shortAnswer: false },
                studyMaterial: studyMaterial ?? resolvedMaterial ?? null,
                materialId: resolvedMaterial ? resolvedMaterial.id : undefined,
                materialTitle: materialTitle ?? (resolvedMaterial ? resolvedMaterial.title : undefined),
                startDateTime: String(startDateTime),
                endDateTime: String(endDateTime),
            };
            logger_1.logger.info("[generateFromNotes] calling quizService.generateQuizFromNotes", {
                teacherId: teacher.id,
                materialId: quizPayload.materialId ?? null,
                title: quizPayload.title,
                numberOfQuestions: quizPayload.numberOfQuestions,
            });
            let serviceResult;
            try {
                serviceResult = await quiz_service_1.quizService.generateQuizFromNotes(teacher.id, quizPayload);
            }
            catch (svcErr) {
                const svcMessage = svcErr instanceof Error ? svcErr.message : String(svcErr);
                logger_1.logger.warn("[generateFromNotes] service threw an error", {
                    message: svcMessage,
                });
                serviceResult = svcErr;
            }
            if (serviceResult && typeof serviceResult === "object" && "id" in serviceResult) {
                return res.status(201).json({
                    success: true,
                    data: serviceResult,
                    message: "Quiz generated successfully from study material",
                });
            }
            const possibleRaw = (serviceResult && (serviceResult.previewRaw || serviceResult.llmRaw || serviceResult.raw)) ||
                (typeof serviceResult === "string" ? serviceResult : null);
            if (possibleRaw) {
                const parseResult = (0, llmParser_1.tryParseLLMResponse)(possibleRaw);
                if (parseResult.parsed && parseResult.valid) {
                    const parsedObj = parseResult.parsed;
                    const questions = Array.isArray(parsedObj.questions)
                        ? parsedObj.questions
                        : Array.isArray(parsedObj)
                            ? parsedObj
                            : null;
                    if (!questions || questions.length === 0) {
                        return res.status(200).json({
                            success: false,
                            message: "Parsed LLM output but found no questions. Preview provided.",
                            previewRaw: parseResult.raw ?? possibleRaw,
                            parsedAttempt: parseResult.parsed,
                            validationErrors: parseResult.validationErrors ?? null,
                            source: parseResult.source ?? null,
                        });
                    }
                    const mappedQuestions = questions.map((q) => ({
                        type: q.type,
                        question: q.question,
                        options: q.options ?? null,
                        correctAnswer: q.answer ?? q.correctAnswer ?? null,
                        marks: Number(q.marks ?? 1),
                        difficulty: q.difficulty ?? quizPayload.difficulty,
                        explanation: q.explanation ?? null,
                    }));
                    try {
                        const createdQuiz = await prisma_1.prisma.quiz.create({
                            data: {
                                title: quizPayload.title,
                                subject: quizPayload.subject,
                                class: quizPayload.class,
                                difficulty: quizPayload.difficulty,
                                timer: quizPayload.timer,
                                teacherId: teacher.id,
                                startDateTime: new Date(quizPayload.startDateTime),
                                endDateTime: new Date(quizPayload.endDateTime),
                                status: "generated", // Use valid enum value (generated|published|archived)
                                questions: mappedQuestions,
                                rawOutput: parseResult.raw ?? possibleRaw,
                                materialId: quizPayload.materialId ?? null,
                                numberOfQuestions: mappedQuestions.length,
                            },
                            include: { questions: true },
                        });
                        // Track quiz creation activity
                        try {
                            await prisma_1.prisma.activity.create({
                                data: {
                                    type: 'quiz_created',
                                    description: `Created quiz: "${createdQuiz.title}" for ${createdQuiz.class} - ${createdQuiz.subject}`,
                                    metadata: {
                                        quizId: createdQuiz.id,
                                        title: createdQuiz.title,
                                        subject: createdQuiz.subject,
                                        class: createdQuiz.class,
                                        difficulty: createdQuiz.difficulty,
                                        numberOfQuestions: createdQuiz.numberOfQuestions,
                                        timer: createdQuiz.timer,
                                        materialId: createdQuiz.materialId
                                    },
                                    userId: authedUserId,
                                    quizId: createdQuiz.id,
                                    materialId: createdQuiz.materialId
                                }
                            });
                        }
                        catch (activityError) {
                            logger_1.logger.warn("[generateFromNotes] Failed to track quiz creation activity", { error: activityError });
                        }
                        return res.status(201).json({
                            success: true,
                            data: createdQuiz,
                            message: "Quiz generated successfully from study material",
                        });
                    }
                    catch (dbErr) {
                        const dbMessage = dbErr instanceof Error ? dbErr.message : String(dbErr);
                        logger_1.logger.error("[generateFromNotes] failed to create quiz in DB", {
                            message: dbMessage,
                        });
                        return res.status(500).json({
                            success: false,
                            message: "Failed to save generated quiz to database. Preview provided.",
                            previewRaw: parseResult.raw ?? possibleRaw,
                            parsedAttempt: parseResult.parsed,
                            dbError: dbMessage,
                        });
                    }
                }
                else {
                    return res.status(200).json({
                        success: false,
                        message: "Could not parse LLM output into valid quiz JSON. Preview below so you can review or re-generate.",
                        previewRaw: parseResult.raw ?? possibleRaw,
                        parsedAttempt: parseResult.parsed ?? null,
                        validationErrors: parseResult.validationErrors ?? null,
                        source: parseResult.source ?? null,
                    });
                }
            }
            if (serviceResult instanceof Error) {
                logger_1.logger.warn("[generateFromNotes] quizService threw an Error", {
                    message: serviceResult.message,
                    stack: serviceResult.stack,
                });
                const errAny = serviceResult;
                const attachedRaw = errAny.llmRaw ?? errAny.previewRaw ?? errAny.raw ?? null;
                if (attachedRaw) {
                    const TRUNC = 20000;
                    logger_1.logger.info("[generateFromNotes] Attached LLM raw output (truncated)", {
                        rawPreview: String(attachedRaw).slice(0, TRUNC),
                        length: String(attachedRaw).length,
                    });
                    const parseResult = (0, llmParser_1.tryParseLLMResponse)(attachedRaw);
                    if (parseResult.parsed && parseResult.valid) {
                        return res.status(201).json({
                            success: true,
                            message: "LLM returned parseable quiz content (came attached to error). Preview below.",
                            previewRaw: parseResult.raw ?? attachedRaw,
                            parsedAttempt: parseResult.parsed,
                            source: parseResult.source ?? null,
                        });
                    }
                    return res.status(502).json({
                        success: false,
                        message: "LLM returned invalid JSON. Preview provided for debugging.",
                        previewRaw: parseResult.raw ?? String(attachedRaw).slice(0, TRUNC),
                        parsedAttempt: parseResult.parsed ?? null,
                        validationErrors: parseResult.validationErrors ?? null,
                        source: parseResult.source ?? null,
                    });
                }
                const svcMsg = serviceResult instanceof Error ? serviceResult.message : String(serviceResult);
                return res.status(400).json({ success: false, message: svcMsg ?? "Quiz generation failed" });
            }
            return res.status(200).json({
                success: false,
                message: "Quiz generation did not return a valid quiz or preview. Check server logs for details.",
                debug: { serviceResultType: typeof serviceResult },
            });
        }
        catch (error) {
            const message = error instanceof Error ? error.message : String(error);
            logger_1.logger.error("[generateFromNotes] controller error", { message });
            console.error("Quiz generation controller error:", message, error);
            return res.status(400).json({ success: false, message });
        }
    }
    async publishQuiz(req, res) {
        try {
            const authedUserId = req.user?.id;
            if (!authedUserId)
                return res.status(401).json({ success: false, message: "Unauthorized" });
            console.log("[publishQuiz] User ID:", authedUserId);
            console.log("[publishQuiz] User role:", req.user?.role);
            // Check if user exists first
            const user = await prisma_1.prisma.user.findUnique({ where: { id: authedUserId } });
            console.log("[publishQuiz] User exists:", !!user);
            console.log("[publishQuiz] User role from DB:", user?.role);
            // Use upsert to ensure we always use the same teacher record (consistent with generateFromNotes and getMyQuizzes)
            let teacher;
            try {
                teacher = await prisma_1.prisma.teacher.upsert({
                    where: { userId: authedUserId },
                    update: {
                        // Update name/email if they've changed
                        name: user.name || undefined,
                        email: user.email || undefined,
                    },
                    create: {
                        userId: authedUserId,
                        name: user.name || 'Teacher',
                        email: user.email || '',
                        department: 'General', // Default department
                    },
                });
                console.log("[publishQuiz] Teacher record ID:", teacher.id);
            }
            catch (upsertError) {
                // If upsert fails (e.g., no unique constraint), try findFirst as fallback
                console.log("[publishQuiz] Upsert failed, trying findFirst:", upsertError?.message);
                teacher = await prisma_1.prisma.teacher.findFirst({
                    where: { userId: authedUserId },
                });
                if (!teacher) {
                    console.log("[publishQuiz] No teacher record found, creating new one");
                    teacher = await prisma_1.prisma.teacher.create({
                        data: {
                            userId: authedUserId,
                            name: user.name || 'Teacher',
                            email: user.email || '',
                            department: 'General',
                        },
                    });
                }
                console.log("[publishQuiz] Teacher record ID (fallback):", teacher.id);
            }
            console.log("[publishQuiz] Using teacher ID:", teacher.id);
            const { quizId } = req.params;
            if (!quizId)
                return res.status(400).json({ success: false, message: "Quiz ID is required" });
            await quiz_service_1.quizService.publishQuiz(quizId, teacher.id);
            // Track quiz publishing activity
            try {
                const quiz = await prisma_1.prisma.quiz.findUnique({
                    where: { id: quizId },
                    select: { id: true, title: true, subject: true, class: true }
                });
                if (quiz) {
                    await prisma_1.prisma.activity.create({
                        data: {
                            type: 'quiz_published',
                            description: `Published quiz: "${quiz.title}" to student portal`,
                            metadata: {
                                quizId: quiz.id,
                                title: quiz.title,
                                subject: quiz.subject,
                                class: quiz.class
                            },
                            userId: authedUserId,
                            quizId: quiz.id
                        }
                    });
                }
            }
            catch (activityError) {
                logger_1.logger.warn("[publishQuiz] Failed to track quiz publishing activity", { error: activityError });
            }
            return res.json({ success: true, message: "Quiz published successfully to student portal" });
        }
        catch (error) {
            const message = error instanceof Error ? error.message : String(error);
            logger_1.logger.error("[publishQuiz] error", { message });
            return res.status(400).json({ success: false, message });
        }
    }
    async getTeacherQuizzes(req, res) {
        try {
            const authedUserId = req.user?.id;
            if (!authedUserId) {
                return res.status(401).json({ success: false, message: "Unauthorized" });
            }
            // Check if user exists first
            const user = await prisma_1.prisma.user.findUnique({ where: { id: authedUserId } });
            let teacher = await prisma_1.prisma.teacher.findUnique({
                where: { userId: authedUserId },
            });
            if (!teacher) {
                // If user role is TEACHER but no teacher record exists, create one
                if (user?.role?.toUpperCase() === 'TEACHER') {
                    try {
                        teacher = await prisma_1.prisma.teacher.create({
                            data: {
                                userId: authedUserId,
                                name: user.name || 'Teacher',
                                email: user.email || '',
                                department: 'General', // Default department
                            },
                        });
                    }
                    catch (createError) {
                        return res.status(403).json({ success: false, message: "Only teachers can access this endpoint" });
                    }
                }
                else {
                    return res.status(403).json({ success: false, message: "Only teachers can access this endpoint" });
                }
            }
            const { teacherId } = req.params;
            const targetTeacherId = teacherId || teacher.id;
            const quizzes = await quiz_service_1.quizService.getTeacherQuizzes(targetTeacherId);
            return res.json({
                success: true,
                data: quizzes,
                message: "Teacher quizzes retrieved successfully"
            });
        }
        catch (error) {
            const message = error instanceof Error ? error.message : String(error);
            logger_1.logger.error("[getTeacherQuizzes] error", { message });
            return res.status(400).json({ success: false, message });
        }
    }
    async getMyQuizzes(req, res) {
        try {
            const authedUserId = req.user?.id;
            if (!authedUserId) {
                return res.status(401).json({ success: false, message: "Unauthorized" });
            }
            console.log("[getMyQuizzes] User ID:", authedUserId);
            // Check if user exists first
            const user = await prisma_1.prisma.user.findUnique({ where: { id: authedUserId } });
            console.log("[getMyQuizzes] User exists:", !!user);
            console.log("[getMyQuizzes] User role:", user?.role);
            // Allow both TEACHER and ADMIN roles to access quizzes
            const userRole = user?.role?.toUpperCase();
            if (userRole !== 'TEACHER' && userRole !== 'ADMIN') {
                return res.status(403).json({ success: false, message: "Only teachers and admins can access this endpoint" });
            }
            // Always use upsert to ensure we get the same teacher record
            let teacher;
            try {
                teacher = await prisma_1.prisma.teacher.upsert({
                    where: { userId: authedUserId },
                    update: {
                        // Update name/email if they've changed
                        name: user.name || undefined,
                        email: user.email || undefined,
                    },
                    create: {
                        userId: authedUserId,
                        name: user.name || 'Teacher',
                        email: user.email || '',
                        department: 'General', // Default department
                    },
                });
                console.log("[getMyQuizzes] Teacher record ID:", teacher.id);
            }
            catch (upsertError) {
                // If upsert fails (e.g., no unique constraint), try findFirst as fallback
                console.log("[getMyQuizzes] Upsert failed, trying findFirst:", upsertError?.message);
                teacher = await prisma_1.prisma.teacher.findFirst({
                    where: { userId: authedUserId },
                });
                if (!teacher) {
                    console.log("[getMyQuizzes] No teacher record found, creating new one");
                    teacher = await prisma_1.prisma.teacher.create({
                        data: {
                            userId: authedUserId,
                            name: user.name || 'Teacher',
                            email: user.email || '',
                            department: 'General',
                        },
                    });
                }
                console.log("[getMyQuizzes] Teacher record ID (fallback):", teacher.id);
            }
            console.log("[getMyQuizzes] Using teacher ID:", teacher.id);
            console.log("[getMyQuizzes] Fetching quizzes for teacher:", teacher.id);
            // Also log all quizzes in the database to help debug
            const allQuizzes = await prisma_1.prisma.quiz.findMany({
                select: { id: true, title: true, teacherId: true, createdAt: true }
            });
            console.log("[getMyQuizzes] Total quizzes in database:", allQuizzes.length);
            console.log("[getMyQuizzes] All quiz teacherIds:", allQuizzes.map((q) => ({ id: q.id, teacherId: q.teacherId, title: q.title })));
            const quizzes = await quiz_service_1.quizService.getTeacherQuizzes(teacher.id);
            console.log("[getMyQuizzes] Found quizzes for teacher", teacher.id, ":", quizzes.length);
            if (quizzes.length === 0 && allQuizzes.length > 0) {
                console.warn("[getMyQuizzes] WARNING: No quizzes found for teacher", teacher.id, "but", allQuizzes.length, "quizzes exist in database");
                console.warn("[getMyQuizzes] Teacher IDs in quizzes:", [...new Set(allQuizzes.map((q) => q.teacherId))]);
            }
            return res.json({
                success: true,
                data: quizzes,
                message: "My quizzes retrieved successfully"
            });
        }
        catch (error) {
            const message = error instanceof Error ? error.message : String(error);
            logger_1.logger.error("[getMyQuizzes] error", { message });
            console.error("[getMyQuizzes] Error details:", error);
            return res.status(400).json({ success: false, message });
        }
    }
    async getQuizById(req, res) {
        try {
            const authedUserId = req.user?.id;
            if (!authedUserId) {
                return res.status(401).json({ success: false, message: "Unauthorized" });
            }
            const { quizId } = req.params;
            if (!quizId) {
                return res.status(400).json({ success: false, message: "Quiz ID is required" });
            }
            // Check if user is a teacher
            const teacher = await prisma_1.prisma.teacher.findUnique({
                where: { userId: authedUserId },
            });
            const quiz = await quiz_service_1.quizService.getQuizById(quizId, teacher?.id);
            if (!quiz) {
                return res.status(404).json({ success: false, message: "Quiz not found" });
            }
            return res.json({
                success: true,
                data: quiz,
                message: "Quiz retrieved successfully"
            });
        }
        catch (error) {
            const message = error instanceof Error ? error.message : String(error);
            logger_1.logger.error("[getQuizById] error", { message });
            return res.status(400).json({ success: false, message });
        }
    }
    async listForStudent(req, res) {
        try {
            const authedUserId = req.user?.id;
            if (!authedUserId) {
                return res.status(401).json({ success: false, message: "Unauthorized" });
            }
            // Get all published quizzes (not just currently active ones)
            const quizzes = await prisma_1.prisma.quiz.findMany({
                where: {
                    status: 'published'
                },
                include: {
                    teacher: {
                        include: { user: true }
                    },
                    material: true,
                    _count: { select: { submissions: true } }
                },
                orderBy: { createdAt: 'desc' }
            });
            console.log("[listForStudent] Found quizzes:", quizzes.length);
            console.log("[listForStudent] Quiz details:", quizzes.map((q) => ({
                id: q.id,
                title: q.title,
                class: q.class,
                status: q.status,
                subject: q.subject
            })));
            return res.json({
                success: true,
                data: quizzes,
                message: "Available quizzes retrieved successfully"
            });
        }
        catch (error) {
            const message = error instanceof Error ? error.message : String(error);
            logger_1.logger.error("[listForStudent] error", { message });
            return res.status(400).json({ success: false, message });
        }
    }
    async submitQuiz(req, res) {
        try {
            const authedUserId = req.user?.id;
            if (!authedUserId) {
                return res.status(401).json({ success: false, message: "Unauthorized" });
            }
            console.log("[submitQuiz] User ID:", authedUserId);
            console.log("[submitQuiz] User role:", req.user?.role);
            // Check if user exists first
            const user = await prisma_1.prisma.user.findUnique({ where: { id: authedUserId } });
            console.log("[submitQuiz] User exists:", !!user);
            console.log("[submitQuiz] User role from DB:", user?.role);
            let student = await prisma_1.prisma.student.findUnique({
                where: { userId: authedUserId },
            });
            console.log("[submitQuiz] Student found:", !!student);
            console.log("[submitQuiz] Student ID:", student?.id);
            if (!student) {
                console.log("[submitQuiz] No student record found for user:", authedUserId);
                console.log("[submitQuiz] User role is:", user?.role);
                // If user role is STUDENT but no student record exists, create one
                if (user?.role?.toUpperCase() === 'STUDENT') {
                    console.log("[submitQuiz] Creating missing student record for user:", authedUserId);
                    try {
                        student = await prisma_1.prisma.student.create({
                            data: {
                                userId: authedUserId,
                                name: user.name || 'Student',
                                email: user.email || '',
                                class: '10A', // Default class
                            },
                        });
                        console.log("[submitQuiz] Created student record:", student.id);
                    }
                    catch (createError) {
                        console.log("[submitQuiz] Failed to create student record:", createError);
                        return res.status(403).json({ success: false, message: "Only students can submit quizzes" });
                    }
                }
                else {
                    return res.status(403).json({ success: false, message: "Only students can submit quizzes" });
                }
            }
            const { quizId, answers } = req.body;
            if (!quizId || answers == null) {
                return res.status(400).json({ success: false, message: "Quiz ID and answers are required" });
            }
            // Normalize answers into an array of { answer: string } objects indexed by question order
            let normalizedAnswers;
            if (Array.isArray(answers)) {
                normalizedAnswers = answers.map((a) => (typeof a === 'string' || typeof a === 'number'
                    ? { answer: String(a) }
                    : { answer: (a && (a.answer ?? a.value ?? a.selected ?? null)) ?? null }));
            }
            else if (answers && typeof answers === 'object') {
                // answers is an object like {0: 'A', 1: 'B', ...}
                const entries = Object.keys(answers)
                    .map((k) => [Number(k), answers[k]])
                    .filter(([idx]) => Number.isFinite(idx))
                    .sort((a, b) => a[0] - b[0]);
                normalizedAnswers = entries.map(([, v]) => (typeof v === 'string' || typeof v === 'number'
                    ? { answer: String(v) }
                    : { answer: (v && (v.answer ?? v.value ?? v.selected ?? null)) ?? null }));
            }
            else {
                normalizedAnswers = [];
            }
            // Get the quiz
            const quiz = await prisma_1.prisma.quiz.findUnique({ where: { id: quizId } });
            if (!quiz) {
                return res.status(404).json({ success: false, message: "Quiz not found" });
            }
            // Check if quiz is still active
            const currentDate = new Date();
            if (quiz.endDateTime && new Date(quiz.endDateTime) < currentDate) {
                return res.status(400).json({ success: false, message: "Quiz has ended" });
            }
            // Calculate score
            let totalScore = 0;
            let maxScore = 0;
            const questions = Array.isArray(quiz.questions) ? quiz.questions : [];
            questions.forEach((question, index) => {
                maxScore += question.marks || 1;
                const userAnswer = normalizedAnswers[index];
                if (userAnswer && userAnswer.answer === question.correctAnswer) {
                    totalScore += question.marks || 1;
                }
            });
            // Enforce single attempt: if a submission already exists, block resubmission
            const existing = await prisma_1.prisma.quizSubmission.findUnique({
                where: { quizId_studentId: { quizId, studentId: student.id } },
            }).catch(() => null);
            if (existing) {
                return res.status(409).json({
                    success: false,
                    message: "Quiz already submitted. Only one attempt is allowed.",
                    data: {
                        submissionId: existing.id,
                        score: existing.score,
                        totalMarks: existing.totalMarks,
                        percentage: Math.round((existing.score / (existing.totalMarks || 1)) * 100),
                        submittedAt: existing.submittedAt,
                    },
                });
            }
            const submission = await prisma_1.prisma.quizSubmission.create({
                data: {
                    quizId,
                    studentId: student.id,
                    answers: normalizedAnswers,
                    score: totalScore,
                    totalMarks: maxScore,
                    submittedAt: new Date(),
                },
            });
            return res.json({
                success: true,
                data: {
                    submissionId: submission.id,
                    score: totalScore,
                    totalMarks: maxScore,
                    percentage: Math.round((totalScore / maxScore) * 100)
                },
                message: "Quiz submitted successfully"
            });
        }
        catch (error) {
            const message = error instanceof Error ? error.message : String(error);
            logger_1.logger.error("[submitQuiz] error", { message });
            return res.status(400).json({ success: false, message });
        }
    }
    async getStudentQuizResult(req, res) {
        try {
            const authedUserId = req.user?.id;
            if (!authedUserId) {
                return res.status(401).json({ success: false, message: "Unauthorized" });
            }
            const student = await prisma_1.prisma.student.findUnique({
                where: { userId: authedUserId },
            });
            if (!student) {
                return res.status(403).json({ success: false, message: "Only students can view their results" });
            }
            const { quizId } = req.params;
            if (!quizId) {
                return res.status(400).json({ success: false, message: "Quiz ID is required" });
            }
            // Get the student's submission for this quiz
            const submission = await prisma_1.prisma.quizSubmission.findFirst({
                where: {
                    quizId: quizId,
                    studentId: student.id
                },
                include: {
                    quiz: {
                        include: {
                            teacher: {
                                include: { user: true }
                            }
                        }
                    }
                }
            });
            if (!submission) {
                return res.status(404).json({ success: false, message: "Quiz submission not found" });
            }
            // Get quiz questions for detailed analysis
            const quiz = await prisma_1.prisma.quiz.findUnique({
                where: { id: quizId }
            });
            if (!quiz) {
                return res.status(404).json({ success: false, message: "Quiz not found" });
            }
            // Analyze answers and provide detailed feedback
            const questions = Array.isArray(quiz.questions) ? quiz.questions : [];
            const studentAnswers = submission.answers || [];
            const detailedResults = questions.map((question, index) => {
                const studentAnswer = studentAnswers[index];
                const isCorrect = studentAnswer && studentAnswer.answer === question.correctAnswer;
                return {
                    questionNumber: index + 1,
                    question: question.question,
                    type: question.type,
                    options: question.options,
                    correctAnswer: question.correctAnswer,
                    studentAnswer: studentAnswer ? studentAnswer.answer : 'Not answered',
                    isCorrect: isCorrect,
                    explanation: question.explanation,
                    marks: question.marks,
                    earnedMarks: isCorrect ? question.marks : 0
                };
            });
            return res.json({
                success: true,
                data: {
                    submission: {
                        id: submission.id,
                        score: submission.score,
                        maxScore: submission.maxScore,
                        percentage: Math.round((submission.score / submission.maxScore) * 100),
                        submittedAt: submission.submittedAt
                    },
                    quiz: {
                        id: quiz.id,
                        title: quiz.title,
                        subject: quiz.subject,
                        class: quiz.class,
                        teacher: quiz.teacher?.user?.name || 'Unknown'
                    },
                    detailedResults: detailedResults
                },
                message: "Quiz results retrieved successfully"
            });
        }
        catch (error) {
            const message = error instanceof Error ? error.message : String(error);
            logger_1.logger.error("[getStudentQuizResult] error", { message });
            return res.status(400).json({ success: false, message });
        }
    }
    async deleteQuiz(req, res) {
        try {
            const authedUserId = req.user?.id;
            if (!authedUserId) {
                return res.status(401).json({ success: false, message: "Unauthorized" });
            }
            // Check if user exists first
            const user = await prisma_1.prisma.user.findUnique({ where: { id: authedUserId } });
            let teacher = await prisma_1.prisma.teacher.findUnique({
                where: { userId: authedUserId },
            });
            if (!teacher) {
                // If user role is TEACHER but no teacher record exists, create one
                if (user?.role?.toUpperCase() === 'TEACHER') {
                    try {
                        teacher = await prisma_1.prisma.teacher.create({
                            data: {
                                userId: authedUserId,
                                name: user.name || 'Teacher',
                                email: user.email || '',
                                department: 'General', // Default department
                            },
                        });
                    }
                    catch (createError) {
                        return res.status(403).json({ success: false, message: "Only teachers can delete quizzes" });
                    }
                }
                else {
                    return res.status(403).json({ success: false, message: "Only teachers can delete quizzes" });
                }
            }
            const { quizId } = req.params;
            if (!quizId) {
                return res.status(400).json({ success: false, message: "Quiz ID is required" });
            }
            // Get quiz details before deletion for activity tracking
            const quiz = await prisma_1.prisma.quiz.findFirst({
                where: {
                    id: quizId,
                    teacherId: teacher.id
                },
                select: { id: true, title: true, subject: true, class: true }
            });
            if (!quiz) {
                return res.status(404).json({ success: false, message: "Quiz not found or access denied" });
            }
            // Delete the quiz
            await prisma_1.prisma.quiz.delete({
                where: { id: quizId }
            });
            // Track quiz deletion activity
            try {
                await prisma_1.prisma.activity.create({
                    data: {
                        type: 'quiz_deleted',
                        description: `Deleted quiz: "${quiz.title}"`,
                        metadata: {
                            quizId: quiz.id,
                            title: quiz.title,
                            subject: quiz.subject,
                            class: quiz.class
                        },
                        userId: authedUserId,
                        quizId: quiz.id
                    }
                });
            }
            catch (activityError) {
                logger_1.logger.warn("[deleteQuiz] Failed to track quiz deletion activity", { error: activityError });
            }
            return res.json({ success: true, message: "Quiz deleted successfully" });
        }
        catch (error) {
            const message = error instanceof Error ? error.message : String(error);
            logger_1.logger.error("[deleteQuiz] error", { message });
            return res.status(500).json({ success: false, message });
        }
    }
    async getResults(req, res) {
        try {
            const authedUserId = req.user?.id;
            if (!authedUserId) {
                return res.status(401).json({ success: false, message: "Unauthorized" });
            }
            const teacher = await prisma_1.prisma.teacher.findUnique({
                where: { userId: authedUserId },
            });
            if (!teacher) {
                return res.status(403).json({ success: false, message: "Only teachers can view results" });
            }
            const { quizId } = req.params;
            if (!quizId) {
                return res.status(400).json({ success: false, message: "Quiz ID is required" });
            }
            // Get quiz with submissions
            const quiz = await prisma_1.prisma.quiz.findFirst({
                where: { id: quizId, teacherId: teacher.id },
                include: {
                    submissions: {
                        include: {
                            student: {
                                include: { user: true }
                            }
                        },
                        orderBy: { submittedAt: 'desc' }
                    }
                }
            });
            if (!quiz) {
                return res.status(404).json({ success: false, message: "Quiz not found or access denied" });
            }
            return res.json({
                success: true,
                data: {
                    quiz: {
                        id: quiz.id,
                        title: quiz.title,
                        subject: quiz.subject,
                        class: quiz.class,
                        totalSubmissions: quiz.submissions.length
                    },
                    submissions: quiz.submissions
                },
                message: "Quiz results retrieved successfully"
            });
        }
        catch (error) {
            const message = error instanceof Error ? error.message : String(error);
            logger_1.logger.error("[getResults] error", { message });
            return res.status(400).json({ success: false, message });
        }
    }
}
exports.QuizController = QuizController;
exports.quizController = new QuizController();
