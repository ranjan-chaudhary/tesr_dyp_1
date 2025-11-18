# Changelog - Timetable System Fixes

## Date: Today

### Summary
Fixed multiple issues with the timetable system:
1. Students unable to see timetable files uploaded by admin
2. Admin uploaded files disappearing after page refresh
3. Manual timetable not persisting/storing in admin portal

---

## 1. Fixed: Students Cannot See Timetable Files

### Problem
Admin could upload timetable files, but students couldn't see them even though files were successfully uploaded.

### Root Cause
- The `listTimetableFiles` function was filtering too strictly by `sectionId`
- Class-wide files (where `sectionId` is `null`) were not being included when students had a specific section
- The `getManualsForStudent` function had similar issues

### Files Modified

#### `backend/src/services/timetable.service.ts`
- **`getManualsForStudent`**: Updated to include both section-specific timetables AND class-wide timetables (where `sectionId` is `null`)
- **`listTimetableFiles`**: Updated to include both section-specific files AND class-wide files using `OR` condition
- Added logic to show class-wide timetables/files to all students in that class

#### `backend/src/controllers/timetable.controller.ts`
- **`getStudentTimetableHandler`**: Improved error handling to return helpful messages instead of 404 errors
- Better handling when student is not assigned to a class

#### `frontend/src/pages/student/Timetable.jsx`
- Improved error handling and user feedback
- Better display of error messages from API

### Solution
- Modified queries to use `OR` conditions that include both:
  - Section-specific entries (`sectionId` matches student's section)
  - Class-wide entries (`sectionId` is `null`)
- This ensures students see all relevant timetables regardless of section assignment

---

## 2. Fixed: Admin Uploaded Files Disappearing After Refresh

### Problem
Admin could upload timetable files successfully, but after refreshing the page, the files would disappear from the admin portal.

### Root Cause
- When page refreshed, `selectedClass` state was reset to empty string
- The `useEffect` that fetches files had an early return when `!selectedClass`, clearing the files
- No persistence mechanism to remember the selected class

### Files Modified

#### `frontend/src/pages/admin/Timetable.jsx`
- Added **localStorage persistence** for `selectedClass`:
  - Saves selected class to localStorage when changed
  - Restores selected class on page load
  - Validates that saved class still exists before restoring
- Removed the line that cleared `uploadedFiles` when no class is selected (prevents files from disappearing during refresh)
- Improved error handling in file upload handler

#### `backend/src/services/timetable.service.ts`
- Improved section filtering logic to only apply when a class is selected
- Prevents query conflicts

### Solution
- Implemented localStorage to persist the selected class across page refreshes
- Files remain visible until class is restored from localStorage
- Better state management to prevent data loss during refresh

---

## 3. Fixed: Manual Timetable Not Storing in Admin Portal

### Problem
Admin could create and save a manual timetable successfully, but it wasn't appearing in the "Manual Timetable Preview" section after saving.

### Root Cause
- The save handler was setting the preview from the response, but there might be parameter mismatches
- The fetch query might not match exactly what was saved (especially with `sectionId` and `academicYear` handling)
- No automatic refresh after save

### Files Modified

#### `frontend/src/pages/admin/Timetable.jsx`
- **`handleManualSubmit`**: 
  - After saving, automatically refreshes the preview by fetching the timetable again
  - Ensures preview updates immediately after save
  - Better error handling

#### `backend/src/services/timetable.service.ts`
- **`getManualTimetable`**: 
  - Improved handling of `sectionId` and `academicYear` parameters
  - Ensures exact matching of saved parameters when fetching
  - Handles `undefined`, `null`, and empty string consistently

#### `backend/src/controllers/timetable.controller.ts`
- **`getStudentTimetableHandler`**: Better error messages and logging

### Solution
- After save, frontend automatically refreshes preview by fetching saved timetable
- Query parameters are handled consistently (undefined/null/empty all treated as null)
- Exact matching ensures saved timetable is retrieved correctly

---

## Key Technical Changes

### Backend Changes

1. **Query Logic Improvements**:
   - Added `OR` conditions to include class-wide entries alongside section-specific ones
   - Consistent handling of `null` vs `undefined` for optional parameters
   - Better filtering logic for timetable files

2. **Error Handling**:
   - More helpful error messages instead of generic 404s
   - Better logging for debugging
   - Graceful handling of missing data

### Frontend Changes

1. **State Management**:
   - localStorage persistence for selected class
   - Prevented clearing of data during refresh
   - Automatic refresh after save operations

2. **User Experience**:
   - Better error messages
   - Success notifications
   - Loading states

---

## Testing Recommendations

1. **Student Timetable Visibility**:
   - Upload a file for a class (with or without section)
   - Login as student in that class
   - Verify student can see the file

2. **Admin File Persistence**:
   - Upload a timetable file
   - Refresh the page
   - Verify file still appears (class should be auto-selected)

3. **Manual Timetable Persistence**:
   - Create a manual timetable
   - Verify it appears in preview immediately
   - Refresh page and verify it still appears

---

## Files Changed Summary

### Backend
- `backend/src/services/timetable.service.ts`
- `backend/src/controllers/timetable.controller.ts`

### Frontend
- `frontend/src/pages/admin/Timetable.jsx`
- `frontend/src/pages/student/Timetable.jsx`

---

## Notes

- All changes maintain backward compatibility
- No database schema changes were required
- Changes are focused on query logic and state management
- The fixes ensure data persistence and proper visibility across user roles


