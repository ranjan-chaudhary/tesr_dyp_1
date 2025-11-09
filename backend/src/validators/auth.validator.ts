import { z } from "zod";

export const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  name: z.string().optional(),
  role: z.enum(["STUDENT", "TEACHER", "ADMIN"]).optional()
});

export const loginSchema = z.object({
  // Accept either email or loginId (email format) to be flexible with clients
  email: z.string().email().optional(),
  loginId: z.string().email().optional(),
  password: z.string().min(6)
}).refine((data) => !!data.email || !!data.loginId, {
  message: "Either email or loginId is required",
  path: ["email"],
});
