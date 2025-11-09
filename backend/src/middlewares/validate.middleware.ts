import { Request, Response, NextFunction } from "express";
import { ZodSchema } from "zod";
import createHttpError from "http-errors";

export const validateBody = (schema: ZodSchema<any>) => (req: Request, res: Response, next: NextFunction) => {
  const result = schema.safeParse(req.body);
  if (!result.success) {
    const issues = result.error.flatten();
    return next(createHttpError(400, "Validation failed: " + JSON.stringify(issues)));
  }
  req.body = result.data;
  next();
};
