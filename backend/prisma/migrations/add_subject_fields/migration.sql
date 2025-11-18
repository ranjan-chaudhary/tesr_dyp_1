-- Subject column already exists in Student table in current schema.
-- (Previously added in earlier migration.) No structural changes required here.

-- Update existing records to have default subjects
UPDATE "Student" SET "subject" = 'Mathematics' WHERE "subject" IS NULL;
UPDATE "Teacher" SET "department" = 'Mathematics' WHERE "department" IS NULL;


