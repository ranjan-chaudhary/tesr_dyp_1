"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.registerUser = registerUser;
exports.loginUser = loginUser;
const client_1 = require("@prisma/client");
const bcrypt_1 = __importDefault(require("bcrypt"));
const jwt_util_1 = require("../utils/jwt.util");
const prisma = new client_1.PrismaClient();
/**
 * Register a new user
 */
async function registerUser(email, password, name, role = "STUDENT" // default role if not provided
) {
    // Hash password
    const passwordHash = await bcrypt_1.default.hash(password, 10);
    // Validate role
    const validRoles = ["STUDENT", "TEACHER", "ADMIN"];
    const userRole = validRoles.includes(role.toUpperCase()) ? role.toUpperCase() : "STUDENT";
    // Create user
    const user = await prisma.user.create({
        data: {
            email,
            passwordHash, // make sure your schema has this column
            name,
            role: userRole,
        },
    });
    return user;
}
/**
 * Login a user by email + password
 */
async function loginUser(loginIdentifier, password) {
    // 1️⃣ Find the user by email or loginId (email-like)
    const user = await prisma.user.findFirst({
        where: {
            OR: [
                { email: loginIdentifier },
                { loginId: loginIdentifier }
            ]
        },
        include: {
            student: {
                select: { name: true }
            },
            teacher: {
                select: { name: true }
            }
        }
    });
    if (!user) {
        throw new Error("Invalid email or password");
    }
    // 2️⃣ Check password
    const isMatch = await bcrypt_1.default.compare(password, user.passwordHash);
    if (!isMatch) {
        throw new Error("Invalid email or password");
    }
    // 3️⃣ Generate tokens
    const accessToken = (0, jwt_util_1.signAccessToken)({ id: user.id, role: user.role });
    const refreshToken = (0, jwt_util_1.signRefreshToken)({ id: user.id, role: user.role });
    // 4️⃣ Get the most appropriate name (Student/Teacher name if available, otherwise User name)
    const displayName = user.student?.name || user.teacher?.name || user.name;
    // 5️⃣ Return data
    return {
        user: {
            id: user.id,
            email: user.email,
            role: user.role,
            name: displayName,
        },
        accessToken,
        refreshToken,
    };
}
