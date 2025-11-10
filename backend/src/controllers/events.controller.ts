import { Request, Response, NextFunction } from "express";
import createHttpError from "http-errors";
import { prisma } from "../db/prisma";

interface AuthedRequest extends Request {
	user?: { id: string; role?: string };
}

export const eventsController = {
	// Create event (ADMIN only via route guard)
	create: async (req: AuthedRequest, res: Response, next: NextFunction) => {
		try {
			const { title, description, date, startTime, endTime, location, audience = "ALL", classId } = req.body || {};
			if (!title) return next(createHttpError(400, "Title is required"));
			if (audience === "CLASS" && !classId) return next(createHttpError(400, "classId required for CLASS audience"));

			const created = await prisma.event.create({
				data: {
					title,
					description: description ?? null,
					date: date ? new Date(date) : null,
					startTime: startTime ?? null,
					endTime: endTime ?? null,
					location: location ?? null,
					audience: audience || "ALL",
					classId: classId ?? null,
					createdById: req.user?.id ?? null,
				},
			});
			res.status(201).json({ success: true, data: created });
		} catch (err) {
			next(err);
		}
	},

	// List events visible to current user
	listMine: async (req: AuthedRequest, res: Response, next: NextFunction) => {
		try {
			const userId = req.user?.id;
			if (!userId) return next(createHttpError(401, "Unauthorized"));

			// Resolve student's classId (if student)
			const user = await prisma.user.findUnique({
				where: { id: userId },
				select: { role: true, student: { select: { classId: true } }, teacher: { select: { id: true } } },
			});

			let teacherClassIds: string[] = [];
			let studentClassId: string | null = null;

			if (user?.student) {
				studentClassId = user.student.classId ?? null;
			}
			if (user?.teacher?.id) {
				const assignments = await prisma.classTeacher.findMany({
					where: { teacherId: user.teacher.id },
					select: { classId: true },
				});
				teacherClassIds = Array.from(new Set(assignments.map(a => a.classId)));
			}

			const after = req.query.after ? new Date(String(req.query.after)) : null;

			// Admin can see all events
			let whereAnyAudience: any;
			if (user?.role === "ADMIN") {
				whereAnyAudience = {};
				if (after) whereAnyAudience = { date: { gte: after } };
			} else {
				whereAnyAudience = {
					OR: [
						{ audience: "ALL" },
						...(studentClassId ? [{ audience: "CLASS", classId: studentClassId }] : []),
						...(teacherClassIds.length ? [{ audience: "CLASS", classId: { in: teacherClassIds } }] : []),
					],
				};
				if (after) {
					whereAnyAudience.date = { ...(whereAnyAudience.date || {}), gte: after };
				}
			}

			const events = await prisma.event.findMany({
				where: whereAnyAudience,
				orderBy: [{ date: "asc" }, { createdAt: "desc" }],
			});

			res.json({ success: true, data: events });
		} catch (err) {
			next(err);
		}
	},

	// Delete event (ADMIN only via route guard)
	remove: async (req: AuthedRequest, res: Response, next: NextFunction) => {
		try {
			const id = req.params.id;
			await prisma.event.delete({ where: { id } });
			res.json({ success: true, message: "Event deleted" });
		} catch (err) {
			next(err);
		}
	},
};


