"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.S3 = exports.REFRESH_TOKEN_EXPIRES_IN = exports.ACCESS_TOKEN_EXPIRES_IN = exports.JWT_REFRESH_SECRET = exports.JWT_ACCESS_SECRET = exports.PORT = void 0;
exports.PORT = process.env.PORT ?? 4000;
exports.JWT_ACCESS_SECRET = process.env.JWT_ACCESS_SECRET ?? "dev_access";
exports.JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET ?? "dev_refresh";
exports.ACCESS_TOKEN_EXPIRES_IN = process.env.ACCESS_TOKEN_EXPIRES_IN ?? "15m";
exports.REFRESH_TOKEN_EXPIRES_IN = process.env.REFRESH_TOKEN_EXPIRES_IN ?? "7d";
exports.S3 = {
    endpoint: process.env.S3_ENDPOINT,
    region: process.env.S3_REGION,
    bucket: process.env.S3_BUCKET,
    key: process.env.S3_KEY,
    secret: process.env.S3_SECRET
};
