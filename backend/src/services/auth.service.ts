import { PrismaClient } from "@prisma/client";
import bcrypt from "bcrypt";
import { signAccessToken, signRefreshToken } from "../utils/jwt.util";

const prisma = new PrismaClient();

/**
 * Register a new user
 */
export async function registerUser(
  email: string,
  password: string,
  name?: string,
  role: string = "STUDENT" // default role if not provided
) {
  // Hash password
  const passwordHash = await bcrypt.hash(password, 10);

  // Validate role
  const validRoles = ["STUDENT", "TEACHER", "ADMIN"];
  const userRole = validRoles.includes(role.toUpperCase()) ? role.toUpperCase() : "STUDENT";

  // Create user
  const user = await prisma.user.create({
    data: {
      email,
      passwordHash,  // make sure your schema has this column
      name,
      role: userRole,
    },
  });

  return user;
}

/**
 * Login a user by email + password
 */
export async function loginUser(loginIdentifier: string, password: string) {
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
  const isMatch = await bcrypt.compare(password, user.passwordHash);
  if (!isMatch) {
    throw new Error("Invalid email or password");
  }

  // 3️⃣ Generate tokens
  const accessToken = signAccessToken({ id: user.id, role: user.role });
  const refreshToken = signRefreshToken({ id: user.id, role: user.role });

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
