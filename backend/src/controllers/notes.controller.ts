import { Request, Response, NextFunction } from 'express'
import { uploadFile } from '../services/storage.service'
import { prisma } from '../db/prisma'
import { v4 as uuidv4 } from 'uuid'

/** List notes (optionally filter by uploader/teacherId) */
export const listNotes = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { uploaderId } = req.query
    const where: any = {}
    if (uploaderId) where.uploaderId = uploaderId

    const notes = await prisma.note.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    })

    res.json({ success: true, data: notes })
  } catch (err) {
    next(err)
  }
}

/** Upload a note file (S3 if configured, else local) and save metadata */
export const uploadNote = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No file uploaded' })
    }

    const { originalname, buffer, mimetype, size } = req.file as any
    const key = `notes/${uuidv4()}-${originalname}`

    let url: string, storedKey: string
    try {
      const result = await uploadFile(buffer, key, mimetype)
      url = result.url
      storedKey = result.key
    } catch (uploadErr) {
      console.error('File upload failed:', uploadErr)
      return res.status(500).json({ success: false, message: 'Failed to upload file to storage' })
    }

    // Require authenticated user
    const authUser = (req as any).user
    if (!authUser?.id) {
      return res.status(401).json({ success: false, message: 'Unauthorized' })
    }

    // We store Teacher.id in Note.uploaderId (per your Prisma schema)
    const teacher = await prisma.teacher.findUnique({ where: { userId: authUser.id } })
    if (!teacher) {
      return res.status(403).json({ success: false, message: 'Only teachers can upload notes' })
    }

    const note = await prisma.note.create({
      data: {
        title: req.body.title || originalname,
        filename: originalname,
        s3Key: storedKey, // keeping column name for both S3/local
        mimetype,
        size,
        uploaderId: teacher.id,
      },
    })

    res.status(201).json({ success: true, data: { note, url } })
  } catch (err) {
    console.error('uploadNote error:', err)
    next(err)
  }
}

/** Delete a note by ID */
export const deleteNote = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params as any
    const existing = await prisma.note.findUnique({ where: { id } })
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Note not found' })
    }
    await prisma.note.delete({ where: { id } })
    res.json({ success: true, message: 'Note deleted' })
  } catch (err) {
    next(err)
  }
}

/** Return note metadata (in prod you’d return/stream file or a signed URL) */
export const downloadNote = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params as any
    const note = await prisma.note.findUnique({ where: { id } })
    if (!note) return res.status(404).json({ success: false, message: 'Note not found' })
    res.json({ success: true, data: note })
  } catch (err) {
    next(err)
  }
}
