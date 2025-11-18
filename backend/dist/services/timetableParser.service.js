"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.autoGenerateManualFromTimetableFile = void 0;
const fs_1 = __importDefault(require("fs"));
const XLSX = __importStar(require("xlsx"));
const logger_1 = require("../utils/logger");
const timetable_service_1 = require("./timetable.service");
// eslint-disable-next-line @typescript-eslint/no-var-requires
const pdfParse = require("pdf-parse");
const DAY_LABELS = [
    "monday",
    "tuesday",
    "wednesday",
    "thursday",
    "friday",
    "saturday",
    "sunday",
];
const DEFAULT_PERIOD_SLOTS = Array.from({ length: 10 }, (_val, index) => {
    const startMinutes = 8 * 60 + index * 45;
    const endMinutes = startMinutes + 45;
    return {
        periodNumber: index + 1,
        startTime: minutesToTime(startMinutes),
        endTime: minutesToTime(endMinutes),
    };
});
const SUPPORTED_EXTENSIONS = [".xlsx", ".xls", ".pdf"];
const autoGenerateManualFromTimetableFile = async (input) => {
    const { absolutePath, extension, classId, sectionId, academicYear, createdById } = input;
    const ext = extension.toLowerCase();
    if (!fs_1.default.existsSync(absolutePath)) {
        return {
            manual: null,
            entriesCount: 0,
            sourceType: null,
            error: "Uploaded file is missing on disk",
        };
    }
    if (!SUPPORTED_EXTENSIONS.includes(ext)) {
        return {
            manual: null,
            entriesCount: 0,
            sourceType: null,
            error: `Auto-generation not supported for ${ext} files`,
        };
    }
    try {
        let entries = [];
        let sourceType = null;
        if (ext === ".xlsx" || ext === ".xls") {
            entries = parseExcelTimetable(absolutePath);
            sourceType = "excel";
        }
        else if (ext === ".pdf") {
            entries = await parsePdfTimetable(absolutePath);
            sourceType = "pdf";
        }
        if (!entries.length) {
            return {
                manual: null,
                entriesCount: 0,
                sourceType,
                error: "No timetable rows detected in file",
            };
        }
        const manual = await (0, timetable_service_1.createOrUpdateManualTimetable)({
            classId,
            sectionId,
            academicYear,
            createdById,
            weekType: "regular",
            status: "published",
            entries,
        });
        return {
            manual,
            entriesCount: entries.length,
            sourceType,
        };
    }
    catch (err) {
        const message = err?.message ?? "Unable to auto-generate timetable";
        logger_1.logger.warn({ err: err?.stack ?? err }, "[Timetable] Failed to auto-generate manual timetable from upload");
        return {
            manual: null,
            entriesCount: 0,
            sourceType: ext === ".pdf" ? "pdf" : "excel",
            error: message,
        };
    }
};
exports.autoGenerateManualFromTimetableFile = autoGenerateManualFromTimetableFile;
const parseExcelTimetable = (filePath) => {
    const workbook = XLSX.readFile(filePath, { cellDates: true });
    const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
    const rows = XLSX.utils.sheet_to_json(firstSheet, { header: 1, raw: true });
    if (!rows.length) {
        return [];
    }
    const headerRow = Array.isArray(rows[0]) ? rows[0] : [];
    const columnMeta = headerRow.map((cell, index) => deriveColumnMeta(cell, index));
    const entries = [];
    for (let rowIndex = 1; rowIndex < rows.length; rowIndex += 1) {
        const row = rows[rowIndex] || [];
        const dayValue = row[0];
        const dayOfWeek = normalizeDay(dayValue);
        if (!dayOfWeek)
            continue;
        for (let colIndex = 1; colIndex < row.length; colIndex += 1) {
            const cell = row[colIndex];
            const normalized = normalizeSubjectCell(cell);
            if (!normalized)
                continue;
            const meta = columnMeta[colIndex] || buildDefaultSlot(colIndex - 1);
            entries.push({
                dayOfWeek,
                periodNumber: meta.periodNumber,
                startTime: meta.startTime,
                endTime: meta.endTime,
                subjectName: normalized.subjectName,
                teacherName: normalized.teacherName ?? undefined,
                notes: normalized.notes ?? undefined,
            });
        }
    }
    return dedupeEntries(entries);
};
const parsePdfTimetable = async (filePath) => {
    const buffer = fs_1.default.readFileSync(filePath);
    const pdfContent = await pdfParse(buffer);
    const lines = pdfContent.text
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean);
    if (!lines.length) {
        return [];
    }
    const entries = [];
    const headerLine = lines.find((line) => /period\s*\d+/i.test(line));
    const headerParts = headerLine ? splitStructuredLine(headerLine) : [];
    for (const line of lines) {
        const parts = splitStructuredLine(line);
        if (!parts.length)
            continue;
        const dayOfWeek = normalizeDay(parts[0]);
        if (!dayOfWeek)
            continue;
        const subjects = parts.slice(1);
        subjects.forEach((raw, index) => {
            const normalized = normalizeSubjectCell(raw);
            if (!normalized)
                return;
            const meta = derivePdfColumnMeta(headerParts, index) || buildDefaultSlot(index);
            entries.push({
                dayOfWeek,
                periodNumber: meta.periodNumber,
                startTime: meta.startTime,
                endTime: meta.endTime,
                subjectName: normalized.subjectName,
                teacherName: normalized.teacherName ?? undefined,
                notes: normalized.notes ?? undefined,
            });
        });
    }
    return dedupeEntries(entries);
};
const splitStructuredLine = (line) => {
    if (!line)
        return [];
    const normalized = line.replace(/\t/g, " ").replace(/\|/g, " ");
    return normalized
        .split(/\s{2,}/)
        .map((part) => part.trim())
        .filter(Boolean);
};
const deriveColumnMeta = (cellValue, columnIndex) => {
    const label = typeof cellValue === "string" ? cellValue : "";
    const periodFromLabel = extractPeriodNumber(label);
    const slotFromLabel = extractTimesFromLabel(label);
    const fallbackSlot = buildDefaultSlot(periodFromLabel ? periodFromLabel - 1 : columnIndex - 1);
    return {
        label,
        periodNumber: periodFromLabel ?? fallbackSlot.periodNumber,
        startTime: slotFromLabel?.startTime ?? fallbackSlot.startTime,
        endTime: slotFromLabel?.endTime ?? fallbackSlot.endTime,
    };
};
const derivePdfColumnMeta = (headerParts, index) => {
    if (!headerParts.length)
        return null;
    const label = headerParts[index + 1] || "";
    if (!label)
        return null;
    return deriveColumnMeta(label, index + 1);
};
const buildDefaultSlot = (index) => {
    const normalizedIndex = Number.isFinite(index) && index >= 0 ? index : 0;
    return (DEFAULT_PERIOD_SLOTS[normalizedIndex] ??
        DEFAULT_PERIOD_SLOTS[DEFAULT_PERIOD_SLOTS.length - 1]);
};
const normalizeSubjectCell = (rawValue) => {
    if (rawValue == null)
        return null;
    const stringValue = typeof rawValue === "string"
        ? rawValue.trim()
        : typeof rawValue === "number"
            ? String(rawValue)
            : "";
    if (!stringValue)
        return null;
    const teacherMatch = stringValue.match(/\(([^)]+)\)$/);
    const subjectName = teacherMatch
        ? stringValue.replace(teacherMatch[0], "").trim()
        : stringValue.trim();
    const teacherName = teacherMatch ? teacherMatch[1].trim() : undefined;
    if (!subjectName)
        return null;
    return {
        subjectName,
        teacherName,
        notes: undefined,
    };
};
const normalizeDay = (value) => {
    if (!value)
        return null;
    const stringValue = String(value).trim().toLowerCase();
    const match = DAY_LABELS.find((day) => stringValue.startsWith(day));
    if (!match)
        return null;
    return match.charAt(0).toUpperCase() + match.slice(1);
};
const extractPeriodNumber = (label) => {
    if (!label)
        return null;
    const match = label.match(/(\d+)/);
    if (!match)
        return null;
    return Number(match[1]);
};
const extractTimesFromLabel = (label) => {
    if (!label)
        return null;
    const match = label.match(/(\d{1,2}[:.]\d{2})\s*(am|pm)?\s*[-–]\s*(\d{1,2}[:.]\d{2})\s*(am|pm)?/i);
    if (!match)
        return null;
    const start = toTwentyFourHour(match[1], match[2]);
    const end = toTwentyFourHour(match[3], match[4]);
    if (!start || !end)
        return null;
    return { startTime: start, endTime: end };
};
const minutesToTime = (minutes) => {
    const hours = Math.floor(minutes / 60)
        .toString()
        .padStart(2, "0");
    const mins = Math.floor(minutes % 60)
        .toString()
        .padStart(2, "0");
    return `${hours}:${mins}`;
};
const toTwentyFourHour = (time, meridiem) => {
    if (!time)
        return null;
    let [hourPart, minutePart] = time.replace(".", ":").split(":");
    let hours = Number(hourPart);
    const minutes = Number(minutePart);
    if (Number.isNaN(hours) || Number.isNaN(minutes)) {
        return null;
    }
    const normalizedMeridiem = meridiem?.toLowerCase();
    if (normalizedMeridiem === "pm" && hours < 12) {
        hours += 12;
    }
    else if (normalizedMeridiem === "am" && hours === 12) {
        hours = 0;
    }
    return `${hours.toString().padStart(2, "0")}:${minutes.toString().padStart(2, "0")}`;
};
const dedupeEntries = (entries) => {
    const seen = new Set();
    const unique = [];
    for (const entry of entries) {
        const key = `${entry.dayOfWeek}|${entry.periodNumber}|${entry.startTime}|${entry.subjectName}`;
        if (seen.has(key))
            continue;
        seen.add(key);
        unique.push(entry);
    }
    return unique;
};
