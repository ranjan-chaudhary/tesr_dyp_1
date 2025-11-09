"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.prisma = void 0;
// backend/src/db/prisma.ts
const client_1 = require("@prisma/client");
const prismaClient = global.prisma ??
    new client_1.PrismaClient({
        log: ['query', 'info', 'warn', 'error'], // remove or adjust in prod
    });
if (process.env.NODE_ENV !== 'production') {
    global.prisma = prismaClient;
}
exports.prisma = prismaClient;
exports.default = exports.prisma;
