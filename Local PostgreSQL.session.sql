-- =========================================================
-- Academics DB: full schema (PostgreSQL) — camelCase FIXED
-- =========================================================

-- 0) Extensions
CREATE EXTENSION IF NOT EXISTS pgcrypto;  -- gen_random_uuid()

-- 1) Enum
DROP TYPE IF EXISTS "Role";
CREATE TYPE "Role" AS ENUM ('STUDENT','TEACHER','ADMIN');

-- 2) Drop existing (order matters due to FKs)
DROP TABLE IF EXISTS "RefreshToken" CASCADE;
DROP TABLE IF EXISTS "Note" CASCADE;
DROP TABLE IF EXISTS "Attendance" CASCADE;
DROP TABLE IF EXISTS "Mark" CASCADE;
DROP TABLE IF EXISTS "Question" CASCADE;
DROP TABLE IF EXISTS "Exam" CASCADE;
DROP TABLE IF EXISTS "Teacher" CASCADE;
DROP TABLE IF EXISTS "Student" CASCADE;
DROP TABLE IF EXISTS "User" CASCADE;

-- 3) Tables

-- Users
CREATE TABLE "User" (
  "id"           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "email"        text NOT NULL UNIQUE,
  "passwordHash" text NOT NULL,
  "name"         text,
  "role"         "Role" NOT NULL DEFAULT 'STUDENT',
  "createdAt"    timestamptz NOT NULL DEFAULT now(),
  "updatedAt"    timestamptz NOT NULL DEFAULT now()
);

-- Students
CREATE TABLE "Student" (
  "id"         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "userId"     uuid NOT NULL UNIQUE,
  "rollNo"     text,
  "grade"      text,
  "createdAt"  timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT "fk_student_user"
    FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE
);

-- Teachers
CREATE TABLE "Teacher" (
  "id"         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "userId"     uuid NOT NULL UNIQUE,
  "department" text,
  "createdAt"  timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT "fk_teacher_user"
    FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE
);

-- Exams
CREATE TABLE "Exam" (
  "id"           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "title"        text NOT NULL,
  "description"  text,
  "type"         text NOT NULL,
  "createdById"  uuid,
  "createdAt"    timestamptz NOT NULL DEFAULT now(),
  "startAt"      timestamptz,
  "endAt"        timestamptz,
  "durationMin"  integer,
  "isPublished"  boolean NOT NULL DEFAULT false,
  CONSTRAINT "fk_exam_teacher"
    FOREIGN KEY ("createdById") REFERENCES "Teacher"("id") ON DELETE SET NULL
);

-- Questions
CREATE TABLE "Question" (
  "id"            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "examId"        uuid NOT NULL,
  "questionText"  text NOT NULL,
  "type"          text NOT NULL,
  "options"       jsonb,
  "correctAnswer" text,
  "marks"         integer,
  "createdAt"     timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT "fk_question_exam"
    FOREIGN KEY ("examId") REFERENCES "Exam"("id") ON DELETE CASCADE
);

-- Marks
CREATE TABLE "Mark" (
  "id"             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "studentId"      uuid NOT NULL,
  "examId"         uuid NOT NULL,
  "totalMarks"     integer,
  "obtainedMarks"  integer,
  "gradedBy"       text,
  "gradedAt"       timestamptz,
  "createdAt"      timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT "fk_mark_student"
    FOREIGN KEY ("studentId") REFERENCES "Student"("id") ON DELETE CASCADE,
  CONSTRAINT "fk_mark_exam"
    FOREIGN KEY ("examId") REFERENCES "Exam"("id") ON DELETE CASCADE,
  CONSTRAINT "chk_marks_nonneg" CHECK (
    ("totalMarks" IS NULL OR "totalMarks" >= 0) AND
    ("obtainedMarks" IS NULL OR "obtainedMarks" >= 0)
  ),
  CONSTRAINT "chk_obtained_le_total" CHECK (
    "totalMarks" IS NULL OR "obtainedMarks" IS NULL OR "obtainedMarks" <= "totalMarks"
  )
);

-- Attendance
CREATE TABLE "Attendance" (
  "id"         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "studentId"  uuid NOT NULL,
  "date"       date NOT NULL,
  "present"    boolean NOT NULL,
  "markedBy"   text,
  "createdAt"  timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT "fk_attendance_student"
    FOREIGN KEY ("studentId") REFERENCES "Student"("id") ON DELETE CASCADE,
  CONSTRAINT "uq_attendance_unique" UNIQUE ("studentId","date")
);

-- Notes
CREATE TABLE "Note" (
  "id"         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "title"      text NOT NULL,
  "filename"   text NOT NULL,
  "s3Key"      text NOT NULL,
  "mimetype"   text NOT NULL,
  "size"       integer NOT NULL,
  "uploaderId" uuid,
  "createdAt"  timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT "fk_note_teacher"
    FOREIGN KEY ("uploaderId") REFERENCES "Teacher"("id") ON DELETE SET NULL
);

-- Refresh Tokens
CREATE TABLE "RefreshToken" (
  "id"        uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "tokenHash" text NOT NULL,
  "userId"    uuid NOT NULL,
  "expiresAt" timestamptz NOT NULL,
  "revoked"   boolean NOT NULL DEFAULT false,
  "createdAt" timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT "fk_refresh_user"
    FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE
);

-- 4) Indexes
CREATE INDEX "idx_user_role"                 ON "User"("role");
CREATE INDEX "idx_student_userId"            ON "Student"("userId");
CREATE INDEX "idx_teacher_userId"            ON "Teacher"("userId");
CREATE INDEX "idx_exam_createdById"          ON "Exam"("createdById");
CREATE INDEX "idx_question_examId"           ON "Question"("examId");
CREATE INDEX "idx_mark_studentId"            ON "Mark"("studentId");
CREATE INDEX "idx_mark_examId"               ON "Mark"("examId");
CREATE INDEX "idx_attendance_student_date"   ON "Attendance"("studentId","date");
CREATE INDEX "idx_note_uploaderId"           ON "Note"("uploaderId");
CREATE INDEX "idx_refreshtoken_user_expires" ON "RefreshToken"("userId","expiresAt");

-- 5) Trigger to auto-update "updatedAt" on User
CREATE OR REPLACE FUNCTION set_current_timestamp_updatedAt()
RETURNS trigger AS $$
BEGIN
  NEW."updatedAt" = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS "trigger_set_timestamp_user" ON "User";
CREATE TRIGGER "trigger_set_timestamp_user"
BEFORE UPDATE ON "User"
FOR EACH ROW
EXECUTE FUNCTION set_current_timestamp_updatedAt();




SELECT * FROM Exam