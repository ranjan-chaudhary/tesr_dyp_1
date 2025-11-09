"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.downloadNote = exports.deleteNote = exports.uploadNote = exports.listNotes = void 0;
const storage_service_1 = require("../services/storage.service");
const prisma_1 = require("../db/prisma");
const uuid_1 = require("uuid");
/** List notes (optionally filter by uploader/teacherId) */
const listNotes = async (req, res, next) => {
    try {
        const { uploaderId } = req.query;
        const where = {};
        if (uploaderId)
            where.uploaderId = uploaderId;
        const notes = await prisma_1.prisma.note.findMany({
            where,
            orderBy: { createdAt: 'desc' },
        });
        res.json({ success: true, data: notes });
    }
    catch (err) {
        next(err);
    }
};
exports.listNotes = listNotes;
/** Upload a note file (S3 if configured, else local) and save metadata */
const uploadNote = async (req, res, next) => {
    try {
        if (!req.file) {
            return res.status(400).json({ success: false, message: 'No file uploaded' });
        }
        const { originalname, buffer, mimetype, size } = req.file;
        const key = `notes/${(0, uuid_1.v4)()}-${originalname}`;
        let url, storedKey;
        try {
            const result = await (0, storage_service_1.uploadFile)(buffer, key, mimetype);
            url = result.url;
            storedKey = result.key;
        }
        catch (uploadErr) {
            console.error('File upload failed:', uploadErr);
            return res.status(500).json({ success: false, message: 'Failed to upload file to storage' });
        }
        // Require authenticated user
        const authUser = req.user;
        if (!authUser?.id) {
            return res.status(401).json({ success: false, message: 'Unauthorized' });
        }
        // We store Teacher.id in Note.uploaderId (per your Prisma schema)
        const teacher = await prisma_1.prisma.teacher.findUnique({ where: { userId: authUser.id } });
        if (!teacher) {
            return res.status(403).json({ success: false, message: 'Only teachers can upload notes' });
        }
        const note = await prisma_1.prisma.note.create({
            data: {
                title: req.body.title || originalname,
                filename: originalname,
                s3Key: storedKey, // keeping column name for both S3/local
                mimetype,
                size,
                uploaderId: teacher.id,
            },
        });
        res.status(201).json({ success: true, data: { note, url } });
    }
    catch (err) {
        console.error('uploadNote error:', err);
        next(err);
    }
};
exports.uploadNote = uploadNote;
/** Delete a note by ID */
const deleteNote = async (req, res, next) => {
    try {
        const { id } = req.params;
        const existing = await prisma_1.prisma.note.findUnique({ where: { id } });
        if (!existing) {
            return res.status(404).json({ success: false, message: 'Note not found' });
        }
        await prisma_1.prisma.note.delete({ where: { id } });
        res.json({ success: true, message: 'Note deleted' });
    }
    catch (err) {
        next(err);
    }
};
exports.deleteNote = deleteNote;
/** Return note metadata (in prod you’d return/stream file or a signed URL) */
const downloadNote = async (req, res, next) => {
    try {
        const { id } = req.params;
        const note = await prisma_1.prisma.note.findUnique({ where: { id } });
        if (!note)
            return res.status(404).json({ success: false, message: 'Note not found' });
        res.json({ success: true, data: note });
    }
    catch (err) {
        next(err);
    }
};
exports.downloadNote = downloadNote;
