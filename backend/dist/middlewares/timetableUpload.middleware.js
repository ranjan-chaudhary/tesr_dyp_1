"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.timetableUpload = exports.TIMETABLE_UPLOAD_DIR = void 0;
const multer_1 = __importDefault(require("multer"));
const path_1 = __importDefault(require("path"));
const fs_1 = __importDefault(require("fs"));
const uuid_1 = require("uuid");
exports.TIMETABLE_UPLOAD_DIR = path_1.default.join(__dirname, "../../uploads/timetable");
if (!fs_1.default.existsSync(exports.TIMETABLE_UPLOAD_DIR)) {
    fs_1.default.mkdirSync(exports.TIMETABLE_UPLOAD_DIR, { recursive: true });
}
const allowedExtensions = [".pdf", ".xlsx", ".xls", ".ppt", ".pptx", ".png", ".jpg", ".jpeg", ".webp"];
const storage = multer_1.default.diskStorage({
    destination: function (_req, _file, cb) {
        cb(null, exports.TIMETABLE_UPLOAD_DIR);
    },
    filename: function (_req, file, cb) {
        const ext = path_1.default.extname(file.originalname);
        const name = `${Date.now()}-${(0, uuid_1.v4)()}${ext}`;
        cb(null, name);
    },
});
const fileFilter = (_req, file, cb) => {
    const ext = path_1.default.extname(file.originalname).toLowerCase();
    if (!allowedExtensions.includes(ext)) {
        return cb(new Error("Invalid file type"));
    }
    cb(null, true);
};
exports.timetableUpload = (0, multer_1.default)({
    storage,
    fileFilter,
    limits: {
        fileSize: 20 * 1024 * 1024, // 20MB
    },
});
