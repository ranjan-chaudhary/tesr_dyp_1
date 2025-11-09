import { Router } from "express";
import { register, login, me, refreshToken, logout } from "../controllers/auth.controller";
import { validateBody } from "../middlewares/validate.middleware";
import { registerSchema, loginSchema } from "../validators/auth.validator";

const router = Router();

router.post("/register", validateBody(registerSchema), register);
router.post("/login", validateBody(loginSchema), login);
router.post("/refresh", refreshToken); // uses httpOnly cookie or body
router.post("/logout", logout);
router.get("/me", me);

export default router;
