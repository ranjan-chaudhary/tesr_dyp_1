import { Router, Request, Response } from "express";

const router = Router();

/**
 * @route GET /api/teachers
 * @desc Get all teachers
 */
router.get("/", async (req: Request, res: Response) => {
  try {
    // TODO: Replace with DB query (e.g., Prisma)
    const teachers = [
      { id: 1, name: "Dr. Smith", subject: "Mathematics", email: "smith@example.com" },
      { id: 2, name: "Prof. Johnson", subject: "Physics", email: "johnson@example.com" }
    ];

    res.json({ success: true, data: teachers });
  } catch (error) {
    res.status(500).json({ success: false, error: "Failed to fetch teachers" });
  }
});

/**
 * @route GET /api/teachers/:id
 * @desc Get a single teacher by ID
 */
router.get("/:id", async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    // TODO: Replace with DB query
    const teacher = {
      id: Number(id),
      name: "Dr. Smith",
      subject: "Mathematics",
      email: "smith@example.com"
    };

    if (!teacher) {
      return res.status(404).json({ success: false, error: "Teacher not found" });
    }

    res.json({ success: true, data: teacher });
  } catch (error) {
    res.status(500).json({ success: false, error: "Failed to fetch teacher" });
  }
});

export default router;
