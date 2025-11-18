# Quick Start Guide - Tomorrow

## 🚀 Start Project in 2 Steps

### Step 1: Start Backend
```bash
cd backend
npm run dev
```
✅ Should see: `🚀 Server running on http://localhost:4000`

### Step 2: Start Frontend
```bash
cd frontend
npm run dev
```
✅ Should see: `Local: http://localhost:5173`

---

## ✅ Verify Everything Works

1. Open browser: `http://localhost:5173`
2. Login as admin
3. Go to Timetable page
4. Upload a file → Should work
5. Refresh page → File should still be there ✅

---

## 🐛 If Issues

**Backend won't start?**
- Check port 4000 is free
- Run: `cd backend && npx prisma generate`

**Frontend won't connect?**
- Make sure backend is running first
- Check console for errors

**Timetable not showing?**
- Check browser console (F12)
- Verify user is assigned to a class

---

## 📁 Important Files

- `CHANGELOG_TODAY.md` - What was fixed today
- `PROJECT_STATUS.md` - Full project status
- `QUICK_START.md` - This file

---

**That's it! Everything should work. 🎉**


