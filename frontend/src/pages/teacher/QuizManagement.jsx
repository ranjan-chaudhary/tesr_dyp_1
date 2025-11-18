import React, { useState, useEffect, useCallback, useMemo } from "react";
import { useSelector } from "react-redux";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../../components/ui/card";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { Label } from "../../components/ui/label";
import { quizAPI, notesAPI, activityAPI, marksAPI } from "../../services/api";
import {
  Upload,
  Plus,
  FileText,
  Download,
  Trash2,
  Clock,
  BookOpen,
  Sparkles,
  Send,
  CheckCircle,
  Eye,
  EyeOff,
  Calendar,
  Users,
  Edit,
  Archive,
  Play,
  Square,
  RefreshCw,
} from "lucide-react";

const QuizManagement = () => {
  const { user, role } = useSelector((state) => state.auth);
  const [activeTab, setActiveTab] = useState("uploadNotes");
  const [studyMaterials, setStudyMaterials] = useState([]);
  const [quizzes, setQuizzes] = useState([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [generatedQuiz, setGeneratedQuiz] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [activities, setActivities] = useState([]);
  const [activityStats, setActivityStats] = useState(null);
  const [showActivityFeed, setShowActivityFeed] = useState(false);
  const [marksMap, setMarksMap] = useState({}); // { [quizId]: { open: boolean, loading: boolean, rows: [] } }
  const [quizHistory, setQuizHistory] = useState({
    loading: false,
    items: [],
    error: null,
  });

  const [quizGeneration, setQuizGeneration] = useState({
    loading: false,
    progress: 0,
    status: "idle",
  });

  // Upload form
  const [materialForm, setMaterialForm] = useState({
    title: "",
    subject: "",
    description: "",
    file: null,
  });

  // Quiz form
  const [quizForm, setQuizForm] = useState({
    title: "",
    subject: "",
    class: "",
    timer: 30,
    difficulty: "medium",
    numberOfQuestions: 10,
    questionTypes: {
      multipleChoice: true,
      trueFalse: true,
      shortAnswer: false,
      matching: false,
    },
    enableCameraMonitoring: false,
    selectedMaterial: null,
    startDate: "",
    endDate: "",
    startTime: "09:00",
    endTime: "17:00",
  });

  useEffect(() => {
    if (activeTab === "uploadNotes" && role === "teacher") {
      fetchStudyMaterials();
    }
    if (activeTab === "manageQuizzes") {
      console.log("[QuizManagement] Manage Quizzes tab activated, fetching quizzes...");
      fetchQuizzes();
      fetchActivities();
      fetchActivityStats();
    }
  }, [activeTab, role]);

  // Normalize material object so we always have `id`, `title`, `subject`, `size`, `createdAt`
  const normalizeMaterials = (raw = []) => {
    return (raw || []).map((m) => {
      const id = m.id || m._id || m._key || m.materialId || null;
      return {
        ...m,
        id,
        title: m.title || m.filename || "",
        subject: m.subject || "",
        size: m.size || m.fileSize || 0,
        createdAt: m.createdAt || m.created_at || m.created || new Date().toISOString(),
      };
    });
  };

  const fetchStudyMaterials = async () => {
    try {
      console.log("Fetching study materials...");
      const res = await notesAPI.getMine();
      const materialsRaw = res?.data?.data || res?.data || [];
      const materials = normalizeMaterials(Array.isArray(materialsRaw) ? materialsRaw : [materialsRaw]);
      console.log("Study materials fetched:", materials);
      setStudyMaterials(materials);
    } catch (err) {
      console.error("Error fetching study materials:", err);
      setStudyMaterials([]);
    }
  };

  const fetchQuizzes = async () => {
    try {
      setRefreshing(true);
      console.log("[QuizManagement] ===== FETCHING QUIZZES =====");
      console.log("[QuizManagement] Current user:", user);
      console.log("[QuizManagement] Current user ID:", user?.id);
      
      const res = await quizAPI.getMyQuizzes();
      console.log("[QuizManagement] Raw API response:", res);
      console.log("[QuizManagement] Response data:", res?.data);
      console.log("[QuizManagement] Response data.data:", res?.data?.data);
      console.log("[QuizManagement] Full response structure:", JSON.stringify(res?.data, null, 2));
      
      let quizzesData = [];
      // Backend returns: { success: true, data: [...quizzes], message: "..." }
      if (res?.data?.data) {
        quizzesData = Array.isArray(res.data.data) ? res.data.data : [res.data.data];
      } else if (res?.data && Array.isArray(res.data)) {
        // If data is directly an array
        quizzesData = res.data;
      } else if (res?.data && !res.data.success) {
        // If data is directly an array (no wrapper)
        quizzesData = Array.isArray(res.data) ? res.data : [res.data];
      }
      
      console.log("[QuizManagement] Processed quizzes data:", quizzesData);
      console.log("[QuizManagement] Number of quizzes found:", quizzesData.length);
      
      // Log each quiz's details for debugging
      if (quizzesData.length > 0) {
        console.log("[QuizManagement] Quiz details:", quizzesData.map(q => ({
          id: q.id,
          title: q.title,
          status: q.status,
          teacherId: q.teacherId,
          createdAt: q.createdAt
        })));
      } else {
        console.warn("[QuizManagement] ⚠️ No quizzes found. This could mean:");
        console.warn("[QuizManagement] 1. No quizzes have been created yet");
        console.warn("[QuizManagement] 2. Quizzes were created with a different teacherId");
        console.warn("[QuizManagement] 3. There's a teacherId mismatch between creation and fetching");
      }
      
      setQuizzes(quizzesData);
      
      // Clear any previous error messages if we got a successful response
      if (res?.data?.success) {
        setMessage("");
      }
    } catch (err) {
      console.error("[QuizManagement] ❌ Error fetching quizzes:", err);
      console.error("[QuizManagement] Error response:", err.response);
      console.error("[QuizManagement] Error details:", err.response?.data || err.message);
      setQuizzes([]);
      const errorMsg = err.response?.data?.message || err.message || "Error fetching quizzes";
      setMessage(`Error: ${errorMsg}`);
      setTimeout(() => setMessage(""), 5000);
    } finally {
      setRefreshing(false);
      console.log("[QuizManagement] ===== FETCH COMPLETE =====");
    }
  };

  const fetchActivities = async () => {
    try {
      const res = await activityAPI.getMyActivities({ limit: 20 });
      setActivities(res.data?.data || []);
    } catch (err) {
      console.error("Error fetching activities:", err);
      setActivities([]);
    }
  };

  const fetchActivityStats = async () => {
    try {
      const res = await activityAPI.getStats(30);
      setActivityStats(res.data?.data || null);
    } catch (err) {
      console.error("Error fetching activity stats:", err);
      setActivityStats(null);
    }
  };

  const normalizeQuizResultRows = useCallback((rawRows = [], quiz = {}) => {
    return (rawRows || []).map((item, index) => {
      const student = item.Student || item.student || {};
      const studentUser = student.user || student.User || {};
      const nameCandidates = [
        item.studentName,
        studentUser.name,
        student.name,
        [student.firstName, student.lastName].filter(Boolean).join(" ").trim(),
        student.firstName,
        student.lastName,
      ].filter((value) => value && value.length);
      const studentName = nameCandidates[0] || "Student";

      const rollNo =
        item.rollNo ||
        item.rollNumber ||
        student.rollNo ||
        student.rollNumber ||
        student.roll ||
        "-";

      // Handle quiz submission format (score, totalMarks) and marks format (obtainedMarks, totalMarks)
      let obtained =
        item.score ??           // Quiz submission format
        item.obtainedMarks ??   // Marks format
        item.marksObtained ??
        item.result ??
        item.grade ??
        0;
      obtained = Number(obtained);
      if (Number.isNaN(obtained)) obtained = 0;

      let total =
        item.totalMarks ??      // Both formats use totalMarks
        item.maxScore ??
        item.examTotal ??
        item.Exam?.totalMarks ??
        quiz.totalMarks ??
        quiz.numberOfQuestions ??
        0;
      total = Number(total);
      if (Number.isNaN(total)) total = 0;
      if (!total && quiz.numberOfQuestions) {
        total = quiz.numberOfQuestions;
      }

      const percentage =
        total > 0 ? Number(((obtained / total) * 100).toFixed(1)) : 0;

      const submittedAt =
        item.submittedAt ||
        item.completedAt ||
        item.gradedAt ||
        item.createdAt ||
        item.updatedAt ||
        null;

      const gradedBy =
        item.gradedByInfo?.name ||
        item.gradedBy ||
        item.teacherName ||
        item.Grader?.name ||
        "System";

      return {
        id: item.id || `${quiz.id || "quiz"}-${item.studentId || student.id || index}`,
        studentName,
        rollNo,
        obtained,
        total,
        gradedBy,
        submittedAt,
        percentage,
      };
    });
  }, []);

  const getQuizResults = useCallback(
    async (quiz) => {
      if (!quiz?.id) return [];
      try {
        const res = await quizAPI.getResults(quiz.id);
        // Backend returns { success: true, data: { quiz: {...}, submissions: [...] } }
        const responseData = res?.data?.data ?? res?.data ?? {};
        const submissions = responseData.submissions || (Array.isArray(responseData) ? responseData : []);
        const raw = Array.isArray(submissions) ? submissions : [];
        console.log(`[QuizManagement] Fetched ${raw.length} submissions for quiz ${quiz.id}:`, raw);
        const rows = normalizeQuizResultRows(raw, quiz);
        console.log(`[QuizManagement] Normalized ${rows.length} rows for quiz ${quiz.id}`);
        if (rows.length) return rows;
      } catch (err) {
        console.warn("Primary quiz results fetch failed, falling back to marks API", err);
      }

      try {
        const fallback = await marksAPI.get({ examId: quiz.id });
        const data = fallback?.data?.data ?? fallback?.data ?? [];
        const raw = Array.isArray(data) ? data : [];
        return normalizeQuizResultRows(raw, quiz);
      } catch (err) {
        console.error("Fallback marks fetch failed for quiz:", quiz?.id, err);
        return []; // Return empty array instead of throwing to prevent breaking history
      }
    },
    [normalizeQuizResultRows]
  );

  const loadQuizHistory = useCallback(
    async (quizzesList = [], existingMarks = {}) => {
      console.log("[QuizManagement] loadQuizHistory called with", quizzesList.length, "quizzes");
      if (!Array.isArray(quizzesList) || quizzesList.length === 0) {
        console.log("[QuizManagement] No quizzes to load history for");
        setQuizHistory({
          loading: false,
          items: [],
          error: quizzes.length === 0 ? "No quizzes found. Please create a quiz first." : "No quizzes created yet.",
        });
        return;
      }

      setQuizHistory((prev) => ({
        ...prev,
        loading: true,
        error: null,
      }));

      const historyEntries = [];
      const marksUpdates = {};

      for (const quiz of quizzesList) {
        try {
          const existingRows = existingMarks[quiz.id]?.rows || [];
          const rows = existingRows.length ? existingRows : await getQuizResults(quiz);
          console.log(`[QuizManagement] Quiz ${quiz.id} (${quiz.title}): ${rows.length} results found`);
          if (rows.length) {
            if (!existingRows.length) {
              marksUpdates[quiz.id] = rows;
            }

            const totalObtained = rows.reduce((sum, row) => sum + (row.obtained || 0), 0);
            const totalPossible = rows.reduce((sum, row) => sum + (row.total || 0), 0);
            const average = totalPossible > 0 ? (totalObtained / totalPossible) * 100 : 0;
            const lastAttemptDate = rows.reduce((latest, row) => {
              if (!row.submittedAt) return latest;
              const current = new Date(row.submittedAt);
              if (!latest || current > latest) return current;
              return latest;
            }, null);

            historyEntries.push({
              quizId: quiz.id,
              title: quiz.title,
              subject: quiz.subject,
              className: quiz.class,
              attempts: rows.length,
              averageScore: Number.isFinite(average) ? Number(average.toFixed(1)) : 0,
              lastAttemptAt: lastAttemptDate ? lastAttemptDate.toISOString() : null,
            });
          }
        } catch (err) {
          console.warn("Failed to load history for quiz:", quiz.id, err);
        }
      }

      if (Object.keys(marksUpdates).length > 0) {
        setMarksMap((prev) => {
          const next = { ...prev };
          Object.entries(marksUpdates).forEach(([quizId, rows]) => {
            const existing = next[quizId] || {};
            next[quizId] = {
              ...existing,
              rows,
              loading: false,
              open: existing.open ?? false,
            };
          });
          return next;
        });
      }

      console.log(`[QuizManagement] Quiz history loaded: ${historyEntries.length} entries`);
      setQuizHistory({
        loading: false,
        items: historyEntries,
        error:
          historyEntries.length === 0
            ? "No quiz attempts recorded yet."
            : null,
      });
    },
    [getQuizResults]
  );

  useEffect(() => {
    if (activeTab === "manageQuizzes") {
      console.log("[QuizManagement] Loading quiz history for", quizzes.length, "quizzes");
      loadQuizHistory(quizzes, marksMap);
    }
  }, [activeTab, quizzes, marksMap, loadQuizHistory]);

  const handleMaterialUpload = async () => {
    if (!materialForm.file) {
      setMessage("Please select a file to upload");
      return;
    }
    if (!materialForm.title) {
      setMessage("Please enter a title");
      return;
    }

    setLoading(true);
    try {
      const formData = new FormData();
      formData.append("file", materialForm.file);
      formData.append("title", materialForm.title);
      formData.append("subject", materialForm.subject || "");
      formData.append("description", materialForm.description || "");

      const uploadResponse = await notesAPI.upload(formData);
      setMessage("Study material uploaded successfully!");
      setMaterialForm({
        title: "",
        subject: "",
        description: "",
        file: null,
      });
      await fetchStudyMaterials();
      
      // Track material upload activity
      try {
        const materialData = uploadResponse.data?.data || uploadResponse.data;
        if (materialData) {
          await activityAPI.getMyActivities(); // This will trigger activity tracking on backend
        }
      } catch (activityError) {
        console.warn("Failed to track material upload activity:", activityError);
      }
    } catch (err) {
      console.error("Upload error:", err);
      setMessage("Error uploading study material");
    } finally {
      setLoading(false);
      setTimeout(() => setMessage(""), 3000);
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setMaterialForm((prev) => ({
      ...prev,
      file,
      title: prev.title || file.name.replace(/\.[^.]+$/, ""),
    }));
  };

  const deleteMaterial = async (id) => {
    try {
      await notesAPI.delete(id);
      setMessage("Material deleted successfully!");
      await fetchStudyMaterials();
    } catch (err) {
      console.error("Delete error:", err);
      setMessage("Error deleting material");
    } finally {
      setTimeout(() => setMessage(""), 3000);
    }
  };

  const handleQuestionTypeChange = (type) => {
    setQuizForm((prev) => ({
      ...prev,
      questionTypes: {
        ...prev.questionTypes,
        [type]: !prev.questionTypes[type],
      },
    }));
  };

  const generateQuizFromNotes = async () => {
    // Frontend validations
    if (!quizForm.title || !quizForm.subject || !quizForm.class) {
      setMessage("Please fill in all required fields: title, subject, and class");
      return;
    }

    if (!quizForm.startDate || !quizForm.endDate || !quizForm.startTime || !quizForm.endTime) {
      setMessage("Please select both start and end dates and times");
      return;
    }

    const selectedTypes = Object.values(quizForm.questionTypes).filter(Boolean);
    if (selectedTypes.length === 0) {
      setMessage("Please select at least one question type");
      return;
    }

    try {
      console.log("=== DEBUG: DATE CONSTRUCTION ===");
      console.log("Start Date:", quizForm.startDate);
      console.log("Start Time:", quizForm.startTime);
      console.log("End Date:", quizForm.endDate);
      console.log("End Time:", quizForm.endTime);

      const startDateTime = new Date(`${quizForm.startDate}T${quizForm.startTime}:00`);
      const endDateTime = new Date(`${quizForm.endDate}T${quizForm.endTime}:00`);

      console.log("Start DateTime:", startDateTime);
      console.log("End DateTime:", endDateTime);
      console.log("Start ISO:", startDateTime.toISOString());
      console.log("End ISO:", endDateTime.toISOString());

      if (isNaN(startDateTime.getTime()) || isNaN(endDateTime.getTime())) {
        setMessage("Invalid date format. Please check your date inputs.");
        return;
      }

      if (startDateTime >= endDateTime) {
        setMessage("End date/time must be after start date/time");
        return;
      }

      if (startDateTime < new Date()) {
        setMessage("Start date/time cannot be in the past");
        return;
      }

      setQuizGeneration({ loading: true, progress: 0, status: "processing" });

      const payload = {
        title: quizForm.title,
        subject: quizForm.subject,
        class: quizForm.class,
        difficulty: quizForm.difficulty,
        timer: parseInt(quizForm.timer, 10),
        numberOfQuestions: parseInt(quizForm.numberOfQuestions, 10),
        questionTypes: quizForm.questionTypes,
        enableCameraMonitoring: quizForm.enableCameraMonitoring,
        // send both keys so backend accepts whichever it expects
        materialId: quizForm.selectedMaterial || null,
        notesId: quizForm.selectedMaterial || null,
        startDateTime: startDateTime.toISOString(),
        endDateTime: endDateTime.toISOString(),
        // Note: Backend sets status to "generated" (valid enum: generated|published|archived)
      };

      console.log("=== FINAL PAYLOAD ===");
      console.log(JSON.stringify(payload, null, 2));

      const tick = setInterval(() => {
        setQuizGeneration((p) => {
          const next = Math.min(100, p.progress + 10);
          return { ...p, progress: next };
        });
      }, 300);

      try {
        console.log("Making API call to generate quiz...");
        const res = await quizAPI.generateFromNotes(payload);
        console.log("API Response:", res);

        const quiz = res?.data?.data || res?.data;
        if (!quiz) {
          throw new Error("No quiz data returned from server");
        }

        setGeneratedQuiz(quiz);
        setQuizGeneration({ loading: false, progress: 100, status: "completed" });
        setMessage("Quiz generated successfully from notes!");

        console.log("[QuizManagement] Quiz created successfully, ID:", quiz.id);
        console.log("[QuizManagement] Quiz teacherId:", quiz.teacherId);
        console.log("[QuizManagement] Current user ID:", user?.id);
        
        // Wait a moment for database to sync, then fetch quizzes
        setTimeout(async () => {
          console.log("[QuizManagement] Refreshing quizzes after creation...");
        await fetchQuizzes();
        }, 1000);
        
        await fetchActivities();
        await fetchActivityStats();

        setTimeout(() => {
          setActiveTab("manageQuizzes");
        }, 1500);
      } catch (err) {
        console.error("Generate quiz error:", err);
        console.error("Error response:", err?.response);

        setQuizGeneration({ loading: false, progress: 0, status: "error" });

        // Prefer backend-sent message
        const errorMessage = err?.response?.data?.message || err.message || "Error generating quiz from notes";

        // If backend specifically says study material not found, provide button hint
        if (err?.response?.data && err.response.data.message && err.response.data.message.toLowerCase().includes("study material not found")) {
          setMessage(
            `Error: ${errorMessage} — The selected study material might have been deleted. Please re-upload or select another material.`
          );
          console.error("Backend validation error details:", err.response.data);
        } else {
          setMessage(`Error: ${errorMessage}`);
        }
      } finally {
        clearInterval(tick);
        setTimeout(() => setMessage(""), 5000);
      }
    } catch (dateError) {
      console.error("Date parsing error:", dateError);
      setMessage("Invalid date format. Please check your date and time inputs.");
    }
  };

  const publishQuiz = async (quizId) => {
    setLoading(true);
    try {
      console.log("Publishing quiz:", quizId);
      const res = await quizAPI.publish(quizId);
      console.log("Publish response:", res);
      setMessage("Quiz published successfully!");
      
      // Clear generated quiz if we're publishing the currently generated one
      if (generatedQuiz?.id === quizId) {
        setGeneratedQuiz(null);
      }
      
      // Wait a moment for database to sync, then refresh quizzes
      // Use a longer delay and retry mechanism to ensure the quiz appears
      setTimeout(async () => {
        console.log("[QuizManagement] Refreshing quizzes after publishing...");
        await fetchQuizzes();
        
        // If still no quizzes after first refresh, wait a bit more and retry
        setTimeout(async () => {
          console.log("[QuizManagement] Retrying quiz fetch after publish...");
          await fetchQuizzes();
          await fetchActivities();
          await fetchActivityStats();
        }, 1000);
        
        await fetchActivities();
        await fetchActivityStats();
        
        // Switch to Manage Quizzes tab if not already there
        if (activeTab !== "manageQuizzes") {
          setActiveTab("manageQuizzes");
        }
      }, 800);
    } catch (err) {
      console.error("Publish quiz error:", err);
      const errorMessage = err?.response?.data?.message || err.message || "Error publishing quiz";
      setMessage(`Error: ${errorMessage}`);
    } finally {
      setLoading(false);
      setTimeout(() => setMessage(""), 3000);
    }
  };


  const unpublishQuiz = async (quizId) => {
    setLoading(true);
    try {
      const res = await quizAPI.unpublish(quizId);
      console.log("Unpublish response:", res);
      setMessage("Quiz unpublished successfully!");
      await fetchQuizzes();
    } catch (err) {
      console.error("Unpublish quiz error:", err);
      const errorMessage = err?.response?.data?.message || err.message || "Error unpublishing quiz";
      setMessage(`Error: ${errorMessage}`);
    } finally {
      setLoading(false);
      setTimeout(() => setMessage(""), 3000);
    }
  };

  const startQuiz = async (quizId) => {
    setLoading(true);
    try {
      const res = await quizAPI.updateStatus(quizId, "active");
      console.log("Start quiz response:", res);
      setMessage("Quiz started successfully!");
      await fetchQuizzes();
    } catch (err) {
      console.error("Start quiz error:", err);
      const errorMessage = err?.response?.data?.message || err.message || "Error starting quiz";
      setMessage(`Error: ${errorMessage}`);
    } finally {
      setLoading(false);
      setTimeout(() => setMessage(""), 3000);
    }
  };

  const endQuiz = async (quizId) => {
    setLoading(true);
    try {
      const res = await quizAPI.updateStatus(quizId, "completed");
      console.log("End quiz response:", res);
      setMessage("Quiz ended successfully!");
      await fetchQuizzes();
    } catch (err) {
      console.error("End quiz error:", err);
      const errorMessage = err?.response?.data?.message || err.message || "Error ending quiz";
      setMessage(`Error: ${errorMessage}`);
    } finally {
      setLoading(false);
      setTimeout(() => setMessage(""), 3000);
    }
  };

  const archiveQuiz = async (quizId) => {
    setLoading(true);
    try {
      const res = await quizAPI.archive(quizId);
      console.log("Archive quiz response:", res);
      setMessage("Quiz archived successfully!");
      await fetchQuizzes();
    } catch (err) {
      console.error("Archive quiz error:", err);
      const errorMessage = err?.response?.data?.message || err.message || "Error archiving quiz";
      setMessage(`Error: ${errorMessage}`);
    } finally {
      setLoading(false);
      setTimeout(() => setMessage(""), 3000);
    }
  };

  // Load marks for a quiz
  const toggleMarksForQuiz = async (quiz) => {
    if (!quiz?.id) return;

    setMarksMap((prev) => {
      const current = prev[quiz.id] || { open: false, loading: false, rows: [] };
      if (current.rows && current.rows.length > 0) {
        return {
          ...prev,
          [quiz.id]: { ...current, open: !current.open },
        };
      }
      return {
        ...prev,
        [quiz.id]: { ...current, open: !current.open, loading: true },
      };
    });

    if (marksMap[quiz.id]?.rows?.length) {
      return;
    }

    try {
      const rows = await getQuizResults(quiz);
      setMarksMap((prev) => ({
        ...prev,
        [quiz.id]: {
          ...(prev[quiz.id] || {}),
          open: true,
          loading: false,
          rows,
        },
      }));
    } catch (err) {
      console.error("Error fetching marks for quiz:", quiz.id, err);
      setMarksMap((prev) => ({
        ...prev,
        [quiz.id]: {
          ...(prev[quiz.id] || {}),
          open: true,
          loading: false,
          rows: [],
          error: err?.response?.data?.message || err.message || "Failed to load marks",
        },
      }));
    }
  };

  const deleteQuiz = async (quizId) => {
    if (!window.confirm("Are you sure you want to delete this quiz? This action cannot be undone.")) {
      return;
    }

    setLoading(true);
    try {
      const res = await quizAPI.delete(quizId);
      console.log("Delete quiz response:", res);
      setMessage("Quiz deleted successfully!");
      await fetchQuizzes();
    } catch (err) {
      console.error("Delete quiz error:", err);
      const errorMessage = err?.response?.data?.message || err.message || "Error deleting quiz";
      setMessage(`Error: ${errorMessage}`);
    } finally {
      setLoading(false);
      setTimeout(() => setMessage(""), 3000);
    }
  };

  const getQuizStatusBadge = (quiz) => {
    const now = new Date();
    const start = new Date(quiz.startDateTime);
    const end = new Date(quiz.endDateTime);

    if (quiz.status === "archived") return { text: "Archived", color: "bg-gray-100 text-gray-800" };
    // "generated" status means the quiz is created but not yet published
    if (quiz.status === "generated") return { text: "Draft", color: "bg-yellow-100 text-yellow-800" };
    if (quiz.status === "published") {
      if (now < start) return { text: "Scheduled", color: "bg-blue-100 text-blue-800" };
      if (now >= start && now <= end) return { text: "Live", color: "bg-green-100 text-green-800" };
      if (now > end) return { text: "Completed", color: "bg-purple-100 text-purple-800" };
    }
    return { text: "Unknown", color: "bg-gray-100 text-gray-800" };
  };

  const formatDateTime = (dateTimeString) => {
    try {
      return new Date(dateTimeString).toLocaleString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch (error) {
      return "Invalid date";
    }
  };

  // For select inputs
  const subjects = [
    "Mathematics",
    "Physics",
    "Chemistry",
    "Biology",
    "English",
    "History",
    "Geography",
    "Computer Science",
  ];
  const classes = ["10A", "10B", "11A", "11B", "12A", "12B"];
  const difficulties = ["easy", "medium", "hard"];
  const quizById = useMemo(() => {
    const map = {};
    (quizzes || []).forEach((quiz) => {
      if (quiz?.id) {
        map[quiz.id] = quiz;
      }
    });
    return map;
  }, [quizzes]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Quiz Management</h1>
        <p className="text-gray-600">Create and manage quizzes for your students</p>
      </div>

      {/* Tabs */}
      <div className="flex space-x-1 bg-gray-100 p-1 rounded-lg">
        {[
          { id: "uploadNotes", label: "Upload Notes", icon: Upload },
          { id: "createQuiz", label: "Create Quiz", icon: Plus },
          { id: "manageQuizzes", label: "Manage Quizzes", icon: Users },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center space-x-2 px-4 py-2 rounded-md transition-colors ${
              activeTab === tab.id ? "bg-white text-blue-600 shadow-sm" : "text-gray-600 hover:text-gray-900"
            }`}
          >
            <tab.icon className="w-4 h-4" />
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* Toast-ish message */}
      {message && (
        <div
          className={`p-3 rounded-md ${
            message.toLowerCase().includes("error")
              ? "bg-red-50 text-red-700 border border-red-200"
              : "bg-green-50 text-green-700 border border-green-200"
          }`}
        >
          {message}
        </div>
      )}

      {/* Upload Notes */}
      {activeTab === "uploadNotes" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Upload Card */}
          <Card>
            <CardHeader>
              <CardTitle>Upload Study Material</CardTitle>
              <CardDescription>Upload PDF files and other study materials for students</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="materialTitle">Title *</Label>
                <Input
                  id="materialTitle"
                  value={materialForm.title}
                  onChange={(e) => setMaterialForm((p) => ({ ...p, title: e.target.value }))}
                  placeholder="Enter notes title"
                />
              </div>

              <div>
                <Label htmlFor="materialSubject">Subject (optional)</Label>
                <select
                  id="materialSubject"
                  value={materialForm.subject}
                  onChange={(e) => setMaterialForm((p) => ({ ...p, subject: e.target.value }))}
                  className="w-full p-2 border border-gray-300 rounded-md"
                >
                  <option value="">Select Subject</option>
                  {subjects.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <Label htmlFor="materialDescription">Description (optional)</Label>
                <textarea
                  id="materialDescription"
                  value={materialForm.description}
                  onChange={(e) => setMaterialForm((p) => ({ ...p, description: e.target.value }))}
                  className="w-full p-2 border border-gray-300 rounded-md h-20"
                  placeholder="Enter notes description"
                />
              </div>

              <div>
                <Label htmlFor="materialFile">Upload File *</Label>
                <input
                  id="materialFile"
                  type="file"
                  accept=".pdf,.doc,.docx,.ppt,.pptx,.txt"
                  onChange={handleFileChange}
                  className="w-full p-2 border border-gray-300 rounded-md"
                />
                <p className="text-sm text-gray-500 mt-1">Supported formats: PDF, DOC, DOCX, PPT, PPTX, TXT</p>
                {materialForm.file && <p className="text-sm text-green-600 mt-1">Selected file: {materialForm.file.name}</p>}
              </div>

              <Button onClick={handleMaterialUpload} disabled={loading} className="w-full" size="lg">
                {loading ? (
                  <div className="flex items-center space-x-2">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                    <span>Uploading...</span>
                  </div>
                ) : (
                  <div className="flex items-center space-x-2">
                    <Upload className="w-5 h-5" />
                    <span>Upload Study Material</span>
                  </div>
                )}
              </Button>
            </CardContent>
          </Card>

          {/* Uploaded Materials */}
          <Card>
            <CardHeader>
              <CardTitle>Uploaded Materials</CardTitle>
              <CardDescription>Your uploaded study materials</CardDescription>
            </CardHeader>
            <CardContent>
              {studyMaterials.length > 0 ? (
                <div className="space-y-3">
                  {studyMaterials.map((m) => (
                    <div key={m.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <div className="flex items-center space-x-3">
                        <FileText className="w-8 h-8 text-blue-500" />
                        <div className="min-w-0">
                          <p className="font-medium truncate">{m.title || m.filename}</p>
                          <p className="text-xs text-gray-500">
                            {m.subject && `${m.subject} • `}
                            {(m.size / 1024).toFixed(1)} KB • {new Date(m.createdAt).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                      <div className="flex space-x-2 shrink-0">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={async () => {
                            try {
                              await notesAPI.download(m.id);
                            } catch (e) {
                              console.error("download error", e);
                            }
                          }}
                          title="Download"
                        >
                          <Download className="w-4 h-4" />
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => deleteMaterial(m.id)} title="Delete">
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <FileText className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-500">No materials uploaded yet</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* Create Quiz */}
      {activeTab === "createQuiz" && (
        <div className="space-y-6">
          {!generatedQuiz ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card className="lg:col-span-2">
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2">
                    <Sparkles className="w-6 h-6 text-blue-500" />
                    <span>Generate Quiz from Notes</span>
                  </CardTitle>
                  <CardDescription>Select study material and AI will automatically generate quiz questions</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  {process.env.NODE_ENV === "development" && (
                    <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-md">
                      <h4 className="font-semibold text-yellow-800 mb-2">Debug Info</h4>
                      <pre className="text-xs text-yellow-700">
                        {JSON.stringify(
                          {
                            title: quizForm.title,
                            subject: quizForm.subject,
                            class: quizForm.class,
                            startDate: quizForm.startDate,
                            endDate: quizForm.endDate,
                            startTime: quizForm.startTime,
                            endTime: quizForm.endTime,
                            hasMaterial: !!quizForm.selectedMaterial,
                          },
                          null,
                          2
                        )}
                      </pre>
                    </div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="quizTitle">Quiz Title *</Label>
                      <Input id="quizTitle" value={quizForm.title} onChange={(e) => setQuizForm((p) => ({ ...p, title: e.target.value }))} placeholder="Enter quiz title" />
                    </div>

                    <div>
                      <Label htmlFor="quizClass">Class *</Label>
                      <select id="quizClass" value={quizForm.class} onChange={(e) => setQuizForm((p) => ({ ...p, class: e.target.value }))} className="w-full p-2 border border-gray-300 rounded-md">
                        <option value="">Select Class</option>
                        {classes.map((cls) => (
                          <option key={cls} value={cls}>
                            {cls}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <Label htmlFor="quizSubject">Subject *</Label>
                      <select id="quizSubject" value={quizForm.subject} onChange={(e) => setQuizForm((p) => ({ ...p, subject: e.target.value }))} className="w-full p-2 border border-gray-300 rounded-md">
                        <option value="">Select Subject</option>
                        {subjects.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <Label htmlFor="quizDifficulty">Difficulty Level</Label>
                      <select id="quizDifficulty" value={quizForm.difficulty} onChange={(e) => setQuizForm((p) => ({ ...p, difficulty: e.target.value }))} className="w-full p-2 border border-gray-300 rounded-md">
                        {difficulties.map((d) => (
                          <option key={d} value={d}>
                            {d.charAt(0).toUpperCase() + d.slice(1)}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <Label htmlFor="quizTimer">Timer (minutes)</Label>
                      <div className="flex items-center space-x-2">
                        <Clock className="w-4 h-4 text-gray-500" />
                        <Input id="quizTimer" type="number" min="5" max="180" value={quizForm.timer} onChange={(e) => setQuizForm((p) => ({ ...p, timer: parseInt(e.target.value || "30", 10) }))} />
                      </div>
                    </div>

                    <div>
                      <Label htmlFor="questionsCount">Number of Questions</Label>
                      <Input id="questionsCount" type="number" min="5" max="50" value={quizForm.numberOfQuestions} onChange={(e) => setQuizForm((p) => ({ ...p, numberOfQuestions: parseInt(e.target.value || "10", 10) }))} />
                    </div>
                  </div>

                  {/* Question Types Section */}
                  <div className="space-y-4 p-4 bg-gray-50 rounded-lg">
                    <Label className="text-base font-semibold">Question Types</Label>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                      <div className="flex items-center space-x-2">
                        <input type="checkbox" id="multipleChoice" checked={quizForm.questionTypes.multipleChoice} onChange={() => handleQuestionTypeChange("multipleChoice")} className="w-4 h-4 text-blue-600 rounded" />
                        <Label htmlFor="multipleChoice" className="cursor-pointer">
                          Multiple Choice
                        </Label>
                      </div>

                      <div className="flex items-center space-x-2">
                        <input type="checkbox" id="trueFalse" checked={quizForm.questionTypes.trueFalse} onChange={() => handleQuestionTypeChange("trueFalse")} className="w-4 h-4 text-blue-600 rounded" />
                        <Label htmlFor="trueFalse" className="cursor-pointer">
                          True False
                        </Label>
                      </div>

                      <div className="flex items-center space-x-2">
                        <input type="checkbox" id="shortAnswer" checked={quizForm.questionTypes.shortAnswer} onChange={() => handleQuestionTypeChange("shortAnswer")} className="w-4 h-4 text-blue-600 rounded" />
                        <Label htmlFor="shortAnswer" className="cursor-pointer">
                          Short Answer
                        </Label>
                      </div>

                      <div className="flex items-center space-x-2">
                        <input type="checkbox" id="matching" checked={quizForm.questionTypes.matching} onChange={() => handleQuestionTypeChange("matching")} className="w-4 h-4 text-blue-600 rounded" />
                        <Label htmlFor="matching" className="cursor-pointer">
                          Matching
                        </Label>
                      </div>
                    </div>

                    <div className="flex items-center space-x-2 pt-2 border-t border-gray-200">
                      <input type="checkbox" id="cameraMonitoring" checked={quizForm.enableCameraMonitoring} onChange={(e) => setQuizForm((p) => ({ ...p, enableCameraMonitoring: e.target.checked }))} className="w-4 h-4 text-blue-600 rounded" />
                      <Label htmlFor="cameraMonitoring" className="cursor-pointer font-medium">
                        Enable Camera Monitoring
                      </Label>
                    </div>
                  </div>

                  {/* Date and Time Selection */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-gray-50 rounded-lg">
                    <div>
                      <Label htmlFor="startDate">Start Date *</Label>
                      <div className="flex items-center space-x-2">
                        <Calendar className="w-4 h-4 text-gray-500" />
                        <Input id="startDate" type="date" value={quizForm.startDate} onChange={(e) => setQuizForm((p) => ({ ...p, startDate: e.target.value }))} min={new Date().toISOString().split("T")[0]} />
                      </div>
                    </div>

                    <div>
                      <Label htmlFor="startTime">Start Time *</Label>
                      <Input id="startTime" type="time" value={quizForm.startTime} onChange={(e) => setQuizForm((p) => ({ ...p, startTime: e.target.value }))} />
                    </div>

                    <div>
                      <Label htmlFor="endDate">End Date *</Label>
                      <div className="flex items-center space-x-2">
                        <Calendar className="w-4 h-4 text-gray-500" />
                        <Input id="endDate" type="date" value={quizForm.endDate} onChange={(e) => setQuizForm((p) => ({ ...p, endDate: e.target.value }))} min={quizForm.startDate || new Date().toISOString().split("T")[0]} />
                      </div>
                    </div>

                    <div>
                      <Label htmlFor="endTime">End Time *</Label>
                      <Input id="endTime" type="time" value={quizForm.endTime} onChange={(e) => setQuizForm((p) => ({ ...p, endTime: e.target.value }))} />
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="studyMaterial">Select Study Material (optional)</Label>
                    {studyMaterials.length > 0 ? (
                      <select id="studyMaterial" value={quizForm.selectedMaterial || ""} onChange={(e) => setQuizForm((p) => ({ ...p, selectedMaterial: e.target.value || null }))} className="w-full p-2 border border-gray-300 rounded-md">
                        <option value="">Select Study Material</option>
                        {studyMaterials.map((m) => (
                          <option key={m.id} value={m.id}>
                            {(m.title || m.filename) + (m.subject ? ` - ${m.subject}` : "")}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <div className="text-center py-6 border-2 border-dashed border-gray-300 rounded-md">
                        <BookOpen className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                        <p className="text-gray-500 mb-3">No study materials uploaded yet</p>
                        <Button onClick={() => setActiveTab("uploadNotes")} variant="outline">
                          <Upload className="w-4 h-4 mr-2" />
                          Upload Notes First
                        </Button>
                      </div>
                    )}
                  </div>

                  <Button
                    onClick={generateQuizFromNotes}
                    disabled={
                      quizGeneration.loading ||
                      !quizForm.title ||
                      !quizForm.subject ||
                      !quizForm.class ||
                      Object.values(quizForm.questionTypes).filter(Boolean).length === 0
                    }
                    className="w-full"
                    size="lg"
                  >
                    {quizGeneration.loading ? (
                      <div className="flex items-center space-x-2">
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                        <span>Generating Quiz... {quizGeneration.progress}%</span>
                      </div>
                    ) : (
                      <div className="flex items-center space-x-2">
                        <Sparkles className="w-5 h-5" />
                        <span>Generate Quiz from Notes</span>
                      </div>
                    )}
                  </Button>

                  {quizGeneration.loading && (
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div className="bg-blue-600 h-2 rounded-full transition-all duration-300" style={{ width: `${quizGeneration.progress}%` }} />
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          ) : (
            <Card className="border-l-4 border-green-500">
              <CardHeader>
                <CardTitle className="flex items-center space-x-2 text-green-600">
                  <CheckCircle className="w-6 h-6" />
                  <span>Quiz Generated Successfully!</span>
                </CardTitle>
                <CardDescription>Review the generated quiz and publish it to student portal</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 bg-green-50 rounded-lg">
                  <div>
                    <p className="text-sm text-gray-600">Quiz Title</p>
                    <p className="font-semibold">{generatedQuiz.title}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Class & Subject</p>
                    <p className="font-semibold">
                      {generatedQuiz.class} — {generatedQuiz.subject}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Questions</p>
                    <p className="font-semibold">{generatedQuiz.numberOfQuestions} questions</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-blue-50 rounded-lg">
                  <div>
                    <p className="text-sm text-gray-600">Starts</p>
                    <p className="font-semibold">{formatDateTime(generatedQuiz.startDateTime)}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Ends</p>
                    <p className="font-semibold">{formatDateTime(generatedQuiz.endDateTime)}</p>
                  </div>
                </div>

                {generatedQuiz.materialTitle && (
                  <div className="space-y-3">
                    <h4 className="font-semibold">Generated from:</h4>
                    <div className="flex items-center space-x-3 p-3 bg-blue-50 rounded-lg">
                      <FileText className="w-8 h-8 text-blue-500" />
                      <div>
                        <p className="font-medium">{generatedQuiz.materialTitle}</p>
                        <p className="text-sm text-gray-600">{generatedQuiz.subject}</p>
                      </div>
                    </div>
                  </div>
                )}

                <div className="flex space-x-3">
                  <Button onClick={() => publishQuiz(generatedQuiz.id)} disabled={loading} className="flex-1" size="lg">
                    {loading ? (
                      <div className="flex items-center space-x-2">
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                        <span>Publishing...</span>
                      </div>
                    ) : (
                      <div className="flex items-center space-x-2">
                        <Send className="w-5 h-5" />
                        <span>Publish to Student Portal</span>
                      </div>
                    )}
                  </Button>
                  <Button variant="outline" onClick={() => setGeneratedQuiz(null)}>
                    Generate New Quiz
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* Manage Quizzes */}
      {activeTab === "manageQuizzes" && (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <div className="flex justify-between items-center">
                <div>
                  <CardTitle>Manage Quizzes</CardTitle>
                  <CardDescription>View, publish, unpublish, and manage all your quizzes</CardDescription>
                </div>
                <div className="flex space-x-2">
                  <Button onClick={() => setActiveTab("createQuiz")} variant="outline" size="sm">
                    <Plus className="w-4 h-4 mr-2" />
                    Create New Quiz
                  </Button>
                  <Button 
                    onClick={() => {
                      console.log("[QuizManagement] Manual refresh triggered");
                      fetchQuizzes();
                    }} 
                    disabled={refreshing} 
                    variant="outline" 
                    size="sm"
                  >
                    <RefreshCw className={`w-4 h-4 mr-2 ${refreshing ? "animate-spin" : ""}`} />
                    Refresh
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {process.env.NODE_ENV === "development" && (
                <div className="mb-4 p-3 bg-gray-100 rounded text-sm">
                  <p>Debug: Found {quizzes.length} quizzes</p>
                  <p>User ID: {user?.id}</p>
                </div>
              )}

              {quizzes.length > 0 ? (
                <div className="space-y-4">
                  {quizzes.map((quiz) => {
                    const status = getQuizStatusBadge(quiz);
                    const now = new Date();
                    const start = new Date(quiz.startDateTime);
                    const end = new Date(quiz.endDateTime);

                    return (
                      <div key={quiz.id} className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50">
                        <div className="flex items-center justify-between">
                          <div className="flex-1">
                            <div className="flex items-center space-x-3 mb-2">
                              <h3 className="font-semibold text-lg">{quiz.title}</h3>
                              <span className={`px-2 py-1 rounded-full text-xs font-medium ${status.color}`}>{status.text}</span>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-sm text-gray-600 mb-3">
                              <div className="flex items-center space-x-2">
                                <Users className="w-4 h-4" />
                                <span>{quiz.class}</span>
                              </div>
                              <div>
                                <span className="font-medium">Subject:</span> {quiz.subject}
                              </div>
                              <div className="flex items-center space-x-2">
                                <Clock className="w-4 h-4" />
                                <span>{quiz.timer} mins</span>
                              </div>
                              <div>
                                <span className="font-medium">Questions:</span> {quiz.numberOfQuestions}
                              </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm text-gray-600">
                              <div>
                                <span className="font-medium">Starts:</span> {formatDateTime(quiz.startDateTime)}
                              </div>
                              <div>
                                <span className="font-medium">Ends:</span> {formatDateTime(quiz.endDateTime)}
                              </div>
                            </div>

                            {quiz.materialTitle && <div className="mt-2 text-xs text-gray-500">Source: {quiz.materialTitle}</div>}
                          </div>

                          <div className="flex space-x-2 ml-4">
                            {/* Show Publish button for "generated" status (valid enum: generated|published|archived) */}
                            {quiz.status === "generated" && (
                              <>
                                <Button size="sm" onClick={() => publishQuiz(quiz.id)} disabled={loading} className="bg-green-600 hover:bg-green-700">
                                  <Eye className="w-4 h-4 mr-1" />
                                  Publish
                                </Button>
                                <Button size="sm" variant="outline" onClick={() => deleteQuiz(quiz.id)} disabled={loading}>
                                  <Trash2 className="w-4 h-4" />
                                </Button>
                              </>
                            )}

                            {quiz.status === "published" && now < start && (
                              <>
                                <Button size="sm" variant="outline" onClick={() => unpublishQuiz(quiz.id)} disabled={loading}>
                                  <EyeOff className="w-4 h-4 mr-1" />
                                  Unpublish
                                </Button>
                                <Button size="sm" onClick={() => startQuiz(quiz.id)} disabled={loading}>
                                  <Play className="w-4 h-4 mr-1" />
                                  Start Now
                                </Button>
                              </>
                            )}

                            {quiz.status === "published" && now >= start && now <= end && (
                              <Button size="sm" variant="outline" onClick={() => endQuiz(quiz.id)} disabled={loading} className="bg-red-600 hover:bg-red-700 text-white">
                                <Square className="w-4 h-4 mr-1" />
                                End Quiz
                              </Button>
                            )}

                            {quiz.status === "published" && now > end && (
                              <Button size="sm" variant="outline" onClick={() => archiveQuiz(quiz.id)} disabled={loading}>
                                <Archive className="w-4 h-4 mr-1" />
                                Archive
                              </Button>
                            )}

                            {quiz.status === "archived" && (
                              <div className="flex space-x-2">
                                <Button size="sm" variant="outline" disabled className="text-gray-400">
                                  <Archive className="w-4 h-4 mr-1" />
                                  Archived
                                </Button>
                                <Button size="sm" variant="outline" onClick={() => deleteQuiz(quiz.id)} disabled={loading}>
                                  <Trash2 className="w-4 h-4" />
                                </Button>
                              </div>
                            )}
                            {/* View Marks always available */}
                            <Button size="sm" variant="outline" onClick={() => toggleMarksForQuiz(quiz)}>
                              View Marks
                            </Button>
                          </div>
                        </div>
                        {/* Marks list */}
                        {marksMap[quiz.id]?.open && (
                          <div className="mt-4 p-3 bg-white rounded border">
                            {marksMap[quiz.id]?.loading ? (
                              <div className="text-sm text-gray-600">Loading marks...</div>
                            ) : marksMap[quiz.id]?.rows?.length > 0 ? (
                              <div className="overflow-x-auto">
                                <table className="w-full text-sm">
                                  <thead className="bg-gray-100">
                                    <tr>
                                      <th className="text-left p-2">Student</th>
                                      <th className="text-left p-2">Roll No</th>
                                      <th className="text-left p-2">Obtained</th>
                                      <th className="text-left p-2">Total</th>
                                      <th className="text-left p-2">Percentage</th>
                                      <th className="text-left p-2">Graded By</th>
                                      <th className="text-left p-2">Submitted</th>
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {marksMap[quiz.id].rows.map((m) => {
                                      const obtained = Number(m.obtained ?? m.obtainedMarks ?? 0);
                                      const total = Number(m.total ?? m.totalMarks ?? 0);
                                      const pct =
                                        typeof m.percentage === "number"
                                          ? m.percentage.toFixed(1)
                                          : total > 0
                                          ? ((obtained / total) * 100).toFixed(1)
                                          : "0.0";
                                      return (
                                        <tr key={m.id} className="border-b hover:bg-gray-50">
                                          <td className="p-2">{m.studentName || "Student"}</td>
                                          <td className="p-2">{m.rollNo || "-"}</td>
                                          <td className="p-2">{obtained}</td>
                                          <td className="p-2">{total || quiz.numberOfQuestions || 0}</td>
                                          <td className="p-2">{pct}%</td>
                                          <td className="p-2">{m.gradedBy || "System"}</td>
                                          <td className="p-2">
                                            {m.submittedAt ? new Date(m.submittedAt).toLocaleString() : "-"}
                                          </td>
                                        </tr>
                                      );
                                    })}
                                  </tbody>
                                </table>
                              </div>
                            ) : (
                              <div className="text-sm text-gray-500">
                                {marksMap[quiz.id]?.error || "No marks found for this quiz yet."}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center py-8">
                  <BookOpen className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-500 mb-4">No quizzes created yet</p>
                  <Button onClick={() => setActiveTab("createQuiz")}>
                    <Plus className="w-4 h-4 mr-2" />
                    Create Your First Quiz
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Quiz History */}
          <Card>
            <CardHeader>
              <div className="flex justify-between items-center">
                <div>
                  <CardTitle>Quiz History</CardTitle>
                  <CardDescription>Review attempts and performance across quizzes</CardDescription>
                </div>
                <Button 
                  onClick={() => {
                    console.log("[QuizManagement] Manually refreshing quiz history");
                    loadQuizHistory(quizzes, marksMap);
                  }} 
                  variant="outline" 
                  size="sm"
                  disabled={quizHistory.loading}
                >
                  <RefreshCw className={`w-4 h-4 mr-2 ${quizHistory.loading ? "animate-spin" : ""}`} />
                  Refresh History
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {quizHistory.loading ? (
                <div className="flex items-center space-x-2 text-sm text-gray-600">
                  <div className="animate-spin h-4 w-4 border-b-2 border-blue-500 rounded-full" />
                  <span>Loading quiz history...</span>
                </div>
              ) : quizHistory.items.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-gray-100">
                      <tr>
                        <th className="text-left p-2">Quiz</th>
                        <th className="text-left p-2">Class</th>
                        <th className="text-left p-2">Subject</th>
                        <th className="text-left p-2">Attempts</th>
                        <th className="text-left p-2">Avg Score</th>
                        <th className="text-left p-2">Last Attempt</th>
                        <th className="text-left p-2">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {quizHistory.items.map((entry) => {
                        const quizRef = quizById[entry.quizId];
                        return (
                          <tr key={entry.quizId} className="border-b hover:bg-gray-50">
                            <td className="p-2 font-medium">{entry.title}</td>
                            <td className="p-2">{entry.className || "-"}</td>
                            <td className="p-2">{entry.subject || "-"}</td>
                            <td className="p-2">{entry.attempts}</td>
                            <td className="p-2">{entry.averageScore}%</td>
                            <td className="p-2">
                              {entry.lastAttemptAt ? new Date(entry.lastAttemptAt).toLocaleString() : "-"}
                            </td>
                            <td className="p-2">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => quizRef && toggleMarksForQuiz(quizRef)}
                                disabled={!quizRef}
                              >
                                View Marks
                              </Button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="text-center py-8">
                  <BookOpen className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-sm text-gray-500 mb-2">
                    {quizHistory.error || "No quiz attempts recorded yet."}
                  </p>
                  {quizzes.length === 0 && (
                    <p className="text-xs text-gray-400 mb-4">
                      Make sure you have created and published quizzes for students to attempt.
                    </p>
                  )}
                  {quizzes.length > 0 && (
                    <p className="text-xs text-gray-400">
                      Quiz history will appear here once students start attempting your quizzes.
                    </p>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Activity Feed */}
          <Card>
            <CardHeader>
              <div className="flex justify-between items-center">
                <div>
                  <CardTitle>Recent Activity</CardTitle>
                  <CardDescription>Track all your quiz management activities</CardDescription>
                </div>
                <div className="flex space-x-2">
                  <Button 
                    onClick={() => setShowActivityFeed(!showActivityFeed)} 
                    variant="outline" 
                    size="sm"
                  >
                    {showActivityFeed ? 'Hide' : 'Show'} Activity Feed
                  </Button>
                  <Button onClick={fetchActivities} variant="outline" size="sm">
                    <RefreshCw className="w-4 h-4 mr-2" />
                    Refresh
                  </Button>
                </div>
              </div>
            </CardHeader>
            {showActivityFeed && (
              <CardContent>
                {activityStats && (
                  <div className="mb-6 grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div className="bg-blue-50 p-4 rounded-lg">
                      <div className="text-2xl font-bold text-blue-600">{activityStats.totalActivities}</div>
                      <div className="text-sm text-blue-800">Total Activities</div>
                      <div className="text-xs text-blue-600">Last {activityStats.period}</div>
                    </div>
                    {activityStats.activitiesByType?.map((stat, index) => (
                      <div key={index} className="bg-gray-50 p-4 rounded-lg">
                        <div className="text-2xl font-bold text-gray-600">{stat._count.type}</div>
                        <div className="text-sm text-gray-800 capitalize">{stat.type.replace('_', ' ')}</div>
                      </div>
                    ))}
                  </div>
                )}

                {activities.length > 0 ? (
                  <div className="space-y-3">
                    {activities.map((activity) => (
                      <div key={activity.id} className="flex items-start space-x-3 p-3 border border-gray-200 rounded-lg">
                        <div className="flex-shrink-0">
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                            activity.type === 'quiz_created' ? 'bg-green-100' :
                            activity.type === 'quiz_published' ? 'bg-blue-100' :
                            activity.type === 'quiz_deleted' ? 'bg-red-100' :
                            activity.type === 'material_uploaded' ? 'bg-purple-100' :
                            'bg-gray-100'
                          }`}>
                            {activity.type === 'quiz_created' && <Plus className="w-4 h-4 text-green-600" />}
                            {activity.type === 'quiz_published' && <Eye className="w-4 h-4 text-blue-600" />}
                            {activity.type === 'quiz_deleted' && <Trash2 className="w-4 h-4 text-red-600" />}
                            {activity.type === 'material_uploaded' && <Upload className="w-4 h-4 text-purple-600" />}
                          </div>
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-gray-900">{activity.description}</p>
                          <p className="text-xs text-gray-500">
                            {new Date(activity.createdAt).toLocaleString()}
                          </p>
                          {activity.quiz && (
                            <p className="text-xs text-blue-600 mt-1">
                              Quiz: {activity.quiz.title} ({activity.quiz.class} - {activity.quiz.subject})
                            </p>
                          )}
                          {activity.material && (
                            <p className="text-xs text-purple-600 mt-1">
                              Material: {activity.material.title}
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <BookOpen className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                    <p className="text-gray-500">No activities yet</p>
                    <p className="text-sm text-gray-400">Your quiz management activities will appear here</p>
                  </div>
                )}
              </CardContent>
            )}
          </Card>
        </div>
      )}
    </div>
  );
};

export default QuizManagement;
