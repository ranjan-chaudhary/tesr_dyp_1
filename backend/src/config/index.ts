export const PORT = process.env.PORT ?? 4000;
export const JWT_ACCESS_SECRET = process.env.JWT_ACCESS_SECRET ?? "dev_access";
export const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET ?? "dev_refresh";
export const ACCESS_TOKEN_EXPIRES_IN = process.env.ACCESS_TOKEN_EXPIRES_IN ?? "15m";
export const REFRESH_TOKEN_EXPIRES_IN = process.env.REFRESH_TOKEN_EXPIRES_IN ?? "7d";

export const S3 = {
  endpoint: process.env.S3_ENDPOINT,
  region: process.env.S3_REGION,
  bucket: process.env.S3_BUCKET,
  key: process.env.S3_KEY,
  secret: process.env.S3_SECRET
};
