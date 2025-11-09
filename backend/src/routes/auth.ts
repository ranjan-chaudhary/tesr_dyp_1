import { Router, Request, Response } from "express";

const router = Router();

/**
 * @route POST /api/auth/login
 * @desc User login
 */
router.post("/login", (req: Request, res: Response) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: "Email and password are required" });
  }

  // TODO: validate user from DB and generate JWT
  res.json({ message: "Login successful (stub)", email });
});

/**
 * @route POST /api/auth/send-otp
 * @desc Send OTP to email for password reset
 */
router.post("/send-otp", (req: Request, res: Response) => {
  const { email } = req.body;

  if (!email) {
    return res.status(400).json({ error: "Email is required" });
  }

  // TODO: generate OTP, save in DB/Redis, send via email service
  res.json({ message: "OTP sent successfully (stub)", email });
});

/**
 * @route POST /api/auth/reset-password
 * @desc Reset password using OTP
 */
router.post("/reset-password", (req: Request, res: Response) => {
  const { email, otp, newPassword } = req.body;

  if (!email || !otp || !newPassword) {
    return res.status(400).json({ error: "Email, OTP and new password are required" });
  }

  // TODO: verify OTP, update password in DB
  res.json({ message: "Password reset successful (stub)", email });
});

export default router;
