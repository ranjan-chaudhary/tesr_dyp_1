import multer from "multer";
import path from "path";
import fs from "fs";
import { v4 as uuidv4 } from "uuid";

export const TIMETABLE_UPLOAD_DIR = path.join(__dirname, "../../uploads/timetable");

if (!fs.existsSync(TIMETABLE_UPLOAD_DIR)) {
  fs.mkdirSync(TIMETABLE_UPLOAD_DIR, { recursive: true });
}

const allowedExtensions = [".pdf", ".xlsx", ".xls", ".ppt", ".pptx", ".png", ".jpg", ".jpeg", ".webp"];

const storage = multer.diskStorage({
  destination: function (_req, _file, cb) {
    cb(null, TIMETABLE_UPLOAD_DIR);
  },
  filename: function (_req, file, cb) {
    const ext = path.extname(file.originalname);
    const name = `${Date.now()}-${uuidv4()}${ext}`;
    cb(null, name);
  },
});

const fileFilter: multer.Options["fileFilter"] = (_req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase();
  if (!allowedExtensions.includes(ext)) {
    return cb(new Error("Invalid file type"));
  }
  cb(null, true);
};

export const timetableUpload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 20 * 1024 * 1024, // 20MB
  },
});


