// backend/src/utils/jwt.util.ts
import jwt, { SignOptions, Secret } from "jsonwebtoken";
import {
  JWT_ACCESS_SECRET,
  JWT_REFRESH_SECRET,
  ACCESS_TOKEN_EXPIRES_IN,
  REFRESH_TOKEN_EXPIRES_IN,
} from "../config";

type JwtPayload = { id: string; role?: string; [k: string]: any };

const accessSecret: Secret = JWT_ACCESS_SECRET as Secret;
const refreshSecret: Secret = JWT_REFRESH_SECRET as Secret;

export const signAccessToken = (payload: JwtPayload): string => {
  const opts: SignOptions = { expiresIn: ACCESS_TOKEN_EXPIRES_IN as SignOptions["expiresIn"] };
  return jwt.sign(payload as string | object | Buffer, accessSecret, opts);
};

export const signRefreshToken = (payload: JwtPayload): string => {
  const opts: SignOptions = { expiresIn: REFRESH_TOKEN_EXPIRES_IN as SignOptions["expiresIn"] };
  return jwt.sign(payload as string | object | Buffer, refreshSecret, opts);
};

export const verifyAccessToken = (token: string): JwtPayload => {
  return jwt.verify(token, accessSecret) as JwtPayload;
};

export const verifyRefreshToken = (token: string): JwtPayload => {
  return jwt.verify(token, refreshSecret) as JwtPayload;
};
