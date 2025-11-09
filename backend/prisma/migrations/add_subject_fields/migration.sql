-- Add subject field to Student model
ALTER TABLE "Student" ADD COLUMN "subject" TEXT;

-- Add subject field to Teacher model (if not already exists as department)
-- ALTER TABLE "Teacher" ADD COLUMN "subject" TEXT;

-- Update existing records to have default subjects
UPDATE "Student" SET "subject" = 'Mathematics' WHERE "subject" IS NULL;
UPDATE "Teacher" SET "department" = 'Mathematics' WHERE "department" IS NULL;


