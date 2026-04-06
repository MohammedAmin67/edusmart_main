import React, { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Plus,
  Search,
  Filter,
  Edit,
  Trash2,
  Users,
  BookOpen,
  Clock,
  Award,
  X,
  Save,
  Video,
  CheckCircle2,
  Upload,
  FileText,
  Lightbulb,
  ListPlus,
  HelpCircle,
} from "lucide-react";
import { toast } from "react-hot-toast";
import courseService from "../../services/courseService";

const MAX_VIDEO_SIZE_MB = 250;
const MAX_VIDEO_SIZE_BYTES = MAX_VIDEO_SIZE_MB * 1024 * 1024;

const emptyLesson = () => ({
  _id: undefined,
  title: "",
  description: "",
  duration: "",
  order: 0,
  transcript: "",
  keyPoints: [],
  quiz: {
    title: "",
    description: "",
    timeLimit: 300,
    passingScore: 70,
    xpReward: 100,
    questions: [],
  },
  _localVideoFile: null,
  videoUrl: "",
});

const sanitizeQuiz = (quiz) => {
  if (!quiz) return undefined;

  const questions = (quiz.questions || [])
    .map((q) => {
      const question = (q.question || "").trim();
      const options = Array.isArray(q.options)
        ? q.options.map((o) => (o || "").trim())
        : [];

      if (!question) return null;
      if (options.length !== 4) return null;
      if (options.some((o) => !o)) return null;

      const correctAnswer = Number(q.correctAnswer);

      return {
        question,
        options,
        correctAnswer:
          Number.isInteger(correctAnswer) &&
          correctAnswer >= 0 &&
          correctAnswer <= 3
            ? correctAnswer
            : 0,
        explanation: (q.explanation || "").trim(),
      };
    })
    .filter(Boolean);

  if (questions.length === 0) return undefined;

  return {
    title: (quiz.title || "").trim(),
    description: (quiz.description || "").trim(),
    timeLimit: Number(quiz.timeLimit || 300),
    passingScore: Number(quiz.passingScore || 70),
    xpReward: Number(quiz.xpReward || 100),
    questions,
  };
};

const CourseManagement = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");

  const [showBuilder, setShowBuilder] = useState(false);
  const [builderStep, setBuilderStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [selectedCourse, setSelectedCourse] = useState(null);
  const [showEditModal, setShowEditModal] = useState(false);

  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);

  const [draftCourse, setDraftCourse] = useState({
    title: "",
    description: "",
    category: "",
    duration: "",
    difficulty: "Beginner",
    lessons: [emptyLesson()],
  });

  useEffect(() => {
    fetchCourses();
  }, []);

  const fetchCourses = async () => {
    try {
      setLoading(true);
      const data = await courseService.getMyCourses();
      setCourses(data);
    } catch (error) {
      console.error("Error fetching courses:", error);
      toast.error("Failed to load courses");
    } finally {
      setLoading(false);
    }
  };

  const filteredCourses = useMemo(() => {
    return courses.filter((course) => {
      const matchesSearch =
        course.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        course.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        course.category.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesStatus =
        filterStatus === "all" ||
        (filterStatus === "active" && course.isPublished) ||
        (filterStatus === "draft" && !course.isPublished);

      return matchesSearch && matchesStatus;
    });
  }, [courses, searchQuery, filterStatus]);

  const reviewStats = useMemo(() => {
    const lessons = draftCourse.lessons || [];
    return {
      lessons: lessons.length,
      lessonsWithVideo: lessons.filter((l) => !!l._localVideoFile).length,
      lessonsWithQuiz: lessons.filter(
        (l) => (l.quiz?.questions || []).length > 0,
      ).length,
      totalQuizQuestions: lessons.reduce(
        (sum, l) => sum + (l.quiz?.questions?.length || 0),
        0,
      ),
    };
  }, [draftCourse.lessons]);

  const resetBuilder = () => {
    setBuilderStep(1);
    setDraftCourse({
      title: "",
      description: "",
      category: "",
      duration: "",
      difficulty: "Beginner",
      lessons: [emptyLesson()],
    });
  };

  const openBuilder = () => {
    resetBuilder();
    setShowBuilder(true);
  };

  const validateStep1 = () => {
    if (!draftCourse.title?.trim()) return "Course title is required";
    if (!draftCourse.description?.trim()) return "Description is required";
    if (!draftCourse.category?.trim()) return "Category is required";
    return null;
  };

  const validateLessons = () => {
    if (!draftCourse.lessons?.length) return "Add at least 1 lesson";

    for (let i = 0; i < draftCourse.lessons.length; i++) {
      const l = draftCourse.lessons[i];

      if (!l.title?.trim()) return `Lesson ${i + 1}: title is required`;

      if (l._localVideoFile) {
        if (!l._localVideoFile.type?.startsWith("video/")) {
          return `Lesson ${i + 1}: only video files are allowed`;
        }
        if (l._localVideoFile.size > MAX_VIDEO_SIZE_BYTES) {
          return `Lesson ${i + 1}: video too large (max ${MAX_VIDEO_SIZE_MB}MB)`;
        }
      }

      const questions = l.quiz?.questions || [];
      for (let q = 0; q < questions.length; q++) {
        const qq = questions[q];
        if (!(qq.question || "").trim()) {
          return `Lesson ${i + 1}, Quiz Q${q + 1}: question is required`;
        }
        if (!Array.isArray(qq.options) || qq.options.length !== 4) {
          return `Lesson ${i + 1}, Quiz Q${q + 1}: 4 options are required`;
        }
        if (qq.options.some((o) => !(o || "").trim())) {
          return `Lesson ${i + 1}, Quiz Q${q + 1}: all options are required`;
        }
      }
    }

    return null;
  };

  const handleCreateFullCourse = async () => {
    const err1 = validateStep1();
    if (err1) return toast.error(err1);

    const err2 = validateLessons();
    if (err2) return toast.error(err2);

    setIsSubmitting(true);
    const uploadErrors = [];

    try {
      const lessonsPayload = draftCourse.lessons.map((l, idx) => ({
        title: l.title,
        description: l.description,
        duration: l.duration,
        order: Number.isFinite(l.order) ? l.order : idx,
        transcript: l.transcript || "",
        keyPoints: Array.isArray(l.keyPoints) ? l.keyPoints : [],
        quiz: sanitizeQuiz(l.quiz),
      }));

      const created = await courseService.createCourse({
        title: draftCourse.title,
        description: draftCourse.description,
        category: draftCourse.category,
        difficulty: draftCourse.difficulty,
        duration: draftCourse.duration || "Self-paced",
        lessons: lessonsPayload,
      });

      const courseId = created?.course?._id;
      const createdCourse = created?.course;

      if (!courseId || !createdCourse) {
        throw new Error("Course creation did not return course data");
      }

      for (let i = 0; i < draftCourse.lessons.length; i++) {
        const localLesson = draftCourse.lessons[i];
        const savedLesson = createdCourse.lessons?.[i];
        if (!savedLesson?._id || !localLesson._localVideoFile) continue;

        try {
          await courseService.uploadLessonVideo(
            courseId,
            savedLesson._id,
            localLesson._localVideoFile,
          );
        } catch (e) {
          uploadErrors.push(
            `Lesson ${i + 1}: ${e?.msg || e?.message || "Video upload failed"}`,
          );
        }
      }

      if (uploadErrors.length > 0) {
        toast(
          `Course created successfully. ${uploadErrors.length} video upload(s) failed. You can retry from Edit Course.`,
          { icon: "⚠️" },
        );
        console.warn("Video upload errors:", uploadErrors);
      } else {
        toast.success("Course created successfully! 🎉");
      }

      setShowBuilder(false);
      resetBuilder();
      fetchCourses();
    } catch (error) {
      console.error("Create full course error:", error);
      toast.error(error?.msg || error?.message || "Failed to create course");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEditCourse = (course) => {
    setSelectedCourse(course);
    setShowEditModal(true);
  };

  const handleSaveEdit = async () => {
    if (!selectedCourse) return;

    try {
      const updates = {
        title: selectedCourse.title,
        description: selectedCourse.description,
        category: selectedCourse.category,
        difficulty: selectedCourse.difficulty,
        duration: selectedCourse.duration,
      };

      await courseService.updateCourse(selectedCourse._id, updates);
      toast.success("Course updated successfully! ✅");

      setShowEditModal(false);
      setSelectedCourse(null);
      fetchCourses();
    } catch (error) {
      console.error("Error updating course:", error);
      toast.error(error.msg || "Failed to update course");
    }
  };

  const handleDeleteCourse = async (courseId) => {
    if (!window.confirm("Are you sure you want to delete this course?")) return;
    try {
      await courseService.deleteCourse(courseId);
      toast.success("Course deleted successfully!");
      fetchCourses();
    } catch (error) {
      console.error("Error deleting course:", error);
      toast.error(error.msg || "Failed to delete course");
    }
  };

  const getLevelColor = (level) => {
    switch ((level || "").toLowerCase()) {
      case "beginner":
        return "bg-success/10 text-success border-success/20";
      case "intermediate":
        return "bg-warning/10 text-warning border-warning/20";
      case "advanced":
        return "bg-destructive/10 text-destructive border-destructive/20";
      default:
        return "bg-muted text-muted-foreground border-border";
    }
  };

  const addLesson = () => {
    setDraftCourse((prev) => ({
      ...prev,
      lessons: [...prev.lessons, emptyLesson()],
    }));
  };

  const removeLesson = (idx) => {
    setDraftCourse((prev) => ({
      ...prev,
      lessons: prev.lessons.filter((_, i) => i !== idx),
    }));
  };

  const updateLesson = (idx, patch) => {
    setDraftCourse((prev) => ({
      ...prev,
      lessons: prev.lessons.map((l, i) => (i === idx ? { ...l, ...patch } : l)),
    }));
  };

  const addKeyPoint = (idx) => {
    updateLesson(idx, {
      keyPoints: [...(draftCourse.lessons[idx].keyPoints || []), ""],
    });
  };

  const updateKeyPoint = (lessonIdx, kpIdx, value) => {
    const keyPoints = [...(draftCourse.lessons[lessonIdx].keyPoints || [])];
    keyPoints[kpIdx] = value;
    updateLesson(lessonIdx, { keyPoints });
  };

  const removeKeyPoint = (lessonIdx, kpIdx) => {
    const keyPoints = [
      ...(draftCourse.lessons[lessonIdx].keyPoints || []),
    ].filter((_, i) => i !== kpIdx);
    updateLesson(lessonIdx, { keyPoints });
  };

  const addQuizQuestion = (lessonIdx) => {
    const lesson = draftCourse.lessons[lessonIdx];
    const quiz = lesson.quiz || {};
    const questions = quiz.questions || [];
    const next = [
      ...questions,
      {
        question: "",
        options: ["", "", "", ""],
        correctAnswer: 0,
        explanation: "",
      },
    ];
    updateLesson(lessonIdx, { quiz: { ...quiz, questions: next } });
  };

  const updateQuizQuestion = (lessonIdx, qIdx, patch) => {
    const lesson = draftCourse.lessons[lessonIdx];
    const quiz = lesson.quiz || {};
    const questions = [...(quiz.questions || [])];
    questions[qIdx] = { ...questions[qIdx], ...patch };
    updateLesson(lessonIdx, { quiz: { ...quiz, questions } });
  };

  const removeQuizQuestion = (lessonIdx, qIdx) => {
    const lesson = draftCourse.lessons[lessonIdx];
    const quiz = lesson.quiz || {};
    const questions = (quiz.questions || []).filter((_, i) => i !== qIdx);
    updateLesson(lessonIdx, { quiz: { ...quiz, questions } });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-muted-foreground">Loading courses...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-4 sm:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        <motion.div
          className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <div>
            <h1 className="text-3xl sm:text-4xl font-black text-foreground mb-2">
              Course Management
            </h1>
            <p className="text-muted-foreground">
              Create and manage your courses
            </p>
          </div>
          <button
            onClick={openBuilder}
            className="px-6 py-3 bg-gradient-to-r from-primary to-accent text-white rounded-xl font-bold hover:opacity-90 transition-all shadow-lg flex items-center gap-2"
          >
            <Plus className="w-5 h-5" />
            Add New Course
          </button>
        </motion.div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <motion.div
            className="bg-card rounded-2xl p-6 border border-border shadow-lg"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mb-4">
              <BookOpen className="w-6 h-6 text-primary" />
            </div>
            <h3 className="text-3xl font-black text-foreground mb-1">
              {courses.length}
            </h3>
            <p className="text-sm text-muted-foreground">Total Courses</p>
          </motion.div>

          <motion.div
            className="bg-card rounded-2xl p-6 border border-border shadow-lg"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 }}
          >
            <div className="w-12 h-12 rounded-xl bg-success/10 flex items-center justify-center mb-4">
              <CheckCircle2 className="w-6 h-6 text-success" />
            </div>
            <h3 className="text-3xl font-black text-foreground mb-1">
              {courses.filter((c) => c.isPublished).length}
            </h3>
            <p className="text-sm text-muted-foreground">Active Courses</p>
          </motion.div>

          <motion.div
            className="bg-card rounded-2xl p-6 border border-border shadow-lg"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
          >
            <div className="w-12 h-12 rounded-xl bg-accent/10 flex items-center justify-center mb-4">
              <Users className="w-6 h-6 text-accent" />
            </div>
            <h3 className="text-3xl font-black text-foreground mb-1">
              {courses.reduce(
                (sum, c) => sum + (c.enrolledStudents?.length || 0),
                0,
              )}
            </h3>
            <p className="text-sm text-muted-foreground">Total Enrollments</p>
          </motion.div>

          <motion.div
            className="bg-card rounded-2xl p-6 border border-border shadow-lg"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
          >
            <div className="w-12 h-12 rounded-xl bg-warning/10 flex items-center justify-center mb-4">
              <Award className="w-6 h-6 text-warning" />
            </div>
            <h3 className="text-3xl font-black text-foreground mb-1">
              {courses.reduce((sum, c) => sum + (c.lessons?.length || 0), 0)}
            </h3>
            <p className="text-sm text-muted-foreground">Total Lessons</p>
          </motion.div>
        </div>

        <motion.div
          className="bg-card rounded-2xl p-6 border border-border shadow-lg"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search courses..."
                className="w-full pl-11 pr-4 py-3 bg-muted rounded-xl border border-border text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>

            <div className="relative">
              <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground pointer-events-none" />
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="pl-11 pr-8 py-3 bg-muted rounded-xl border border-border text-foreground focus:outline-none focus:ring-2 focus:ring-primary appearance-none cursor-pointer"
              >
                <option value="all">All Status</option>
                <option value="active">Active</option>
                <option value="draft">Draft</option>
              </select>
            </div>
          </div>
        </motion.div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredCourses.map((course, index) => (
            <motion.div
              key={course._id}
              className="bg-card rounded-2xl border border-border shadow-lg overflow-hidden hover:shadow-xl transition-all"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.03 }}
            >
              <div className="h-40 bg-gradient-to-br from-primary to-accent flex items-center justify-center relative">
                {course.thumbnail ? (
                  <img
                    src={course.thumbnail}
                    alt={course.title}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <Video className="w-12 h-12 text-white opacity-50" />
                )}
                <div className="absolute top-3 right-3">
                  <div
                    className={`px-3 py-1 rounded-lg text-xs font-bold ${
                      course.isPublished
                        ? "bg-success text-white"
                        : "bg-warning text-white"
                    }`}
                  >
                    {course.isPublished ? "Active" : "Draft"}
                  </div>
                </div>
              </div>

              <div className="p-6">
                <h3 className="text-lg font-black text-foreground mb-1 line-clamp-1">
                  {course.title}
                </h3>
                <p className="text-xs text-muted-foreground line-clamp-2">
                  {course.description}
                </p>

                <div className="flex items-center gap-2 my-4">
                  <div className="px-2 py-1 bg-primary/10 text-primary rounded text-xs font-bold">
                    {course.category}
                  </div>
                  <div
                    className={`px-2 py-1 rounded text-xs font-bold border ${getLevelColor(
                      course.difficulty,
                    )}`}
                  >
                    {course.difficulty}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 mb-4 text-sm">
                  <div className="flex items-center gap-2">
                    <Users className="w-4 h-4 text-muted-foreground" />
                    <span className="text-foreground font-semibold">
                      {course.enrolledStudents?.length || 0}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-muted-foreground" />
                    <span className="text-foreground font-semibold">
                      {course.lessons?.length || 0} lessons
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-muted-foreground" />
                    <span className="text-foreground font-semibold">
                      {course.duration}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Award className="w-4 h-4 text-muted-foreground" />
                    <span className="text-foreground font-semibold">
                      {course.lessons?.filter(
                        (l) => (l.quiz?.questions || []).length > 0,
                      ).length || 0}{" "}
                      quizzes
                    </span>
                  </div>
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={() => handleEditCourse(course)}
                    className="flex-1 px-4 py-2 bg-primary text-primary-foreground rounded-lg text-sm font-bold hover:bg-primary/90 transition-all flex items-center justify-center gap-2"
                  >
                    <Edit className="w-4 h-4" />
                    Edit
                  </button>
                  <button
                    onClick={() => handleDeleteCourse(course._id)}
                    className="px-4 py-2 bg-destructive/10 text-destructive rounded-lg text-sm font-bold hover:bg-destructive/20 transition-all flex items-center justify-center"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        {filteredCourses.length === 0 && (
          <div className="text-center py-12">
            <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
              <Search className="w-8 h-8 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-bold text-foreground mb-2">
              No courses found
            </h3>
            <p className="text-sm text-muted-foreground">
              Try adjusting your search or filter criteria
            </p>
          </div>
        )}
      </div>

      <AnimatePresence>
        {showBuilder && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div
              className="bg-card rounded-2xl p-6 sm:p-8 max-w-4xl w-full border border-border shadow-2xl max-h-[90vh] overflow-y-auto"
              initial={{ scale: 0.96, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.96, opacity: 0 }}
            >
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-2xl font-black text-foreground">
                    Create Course
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    Step {builderStep} of 3
                  </p>
                </div>
                <button
                  onClick={() => {
                    if (!isSubmitting) {
                      setShowBuilder(false);
                      resetBuilder();
                    }
                  }}
                  className="w-9 h-9 rounded-lg hover:bg-muted flex items-center justify-center transition-all"
                >
                  <X className="w-5 h-5 text-muted-foreground" />
                </button>
              </div>

              <div className="grid grid-cols-3 gap-2 mb-6">
                {[1, 2, 3].map((s) => (
                  <div
                    key={s}
                    className={`h-2 rounded-full ${builderStep >= s ? "bg-primary" : "bg-muted"}`}
                  />
                ))}
              </div>

              {builderStep === 1 && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-semibold text-foreground mb-2">
                      Course Title *
                    </label>
                    <input
                      type="text"
                      value={draftCourse.title}
                      onChange={(e) =>
                        setDraftCourse((p) => ({
                          ...p,
                          title: e.target.value,
                        }))
                      }
                      placeholder="e.g., JavaScript Fundamentals"
                      className="w-full px-4 py-3 bg-muted rounded-xl border border-border text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-foreground mb-2">
                      Description *
                    </label>
                    <textarea
                      value={draftCourse.description}
                      onChange={(e) =>
                        setDraftCourse((p) => ({
                          ...p,
                          description: e.target.value,
                        }))
                      }
                      placeholder="Brief description of the course..."
                      className="w-full h-28 px-4 py-3 bg-muted rounded-xl border border-border text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary resize-none"
                    />
                  </div>

                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-semibold text-foreground mb-2">
                        Category *
                      </label>
                      <select
                        value={draftCourse.category}
                        onChange={(e) =>
                          setDraftCourse((p) => ({
                            ...p,
                            category: e.target.value,
                          }))
                        }
                        className="w-full px-4 py-3 bg-muted rounded-xl border border-border text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                      >
                        <option value="">Select Category</option>
                        <option value="Web Development">Web Development</option>
                        <option value="Mobile Development">
                          Mobile Development
                        </option>
                        <option value="Data Science">Data Science</option>
                        <option value="AI & ML">AI & ML</option>
                        <option value="Cybersecurity">Cybersecurity</option>
                        <option value="Cloud Computing">Cloud Computing</option>
                        <option value="DevOps">DevOps</option>
                        <option value="Game Development">
                          Game Development
                        </option>
                        <option value="Other">Other</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-foreground mb-2">
                        Level
                      </label>
                      <select
                        value={draftCourse.difficulty}
                        onChange={(e) =>
                          setDraftCourse((p) => ({
                            ...p,
                            difficulty: e.target.value,
                          }))
                        }
                        className="w-full px-4 py-3 bg-muted rounded-xl border border-border text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                      >
                        <option value="Beginner">Beginner</option>
                        <option value="Intermediate">Intermediate</option>
                        <option value="Advanced">Advanced</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-foreground mb-2">
                      Duration
                    </label>
                    <input
                      type="text"
                      value={draftCourse.duration}
                      onChange={(e) =>
                        setDraftCourse((p) => ({
                          ...p,
                          duration: e.target.value,
                        }))
                      }
                      placeholder="e.g., 8 weeks"
                      className="w-full px-4 py-3 bg-muted rounded-xl border border-border text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>

                  <div className="flex gap-3 pt-2">
                    <button
                      onClick={() => {
                        setShowBuilder(false);
                        resetBuilder();
                      }}
                      className="flex-1 px-6 py-3 bg-muted text-foreground rounded-xl font-bold hover:bg-muted/80 transition-all"
                      disabled={isSubmitting}
                    >
                      Cancel
                    </button>
                    <button
                      onClick={() => {
                        const err = validateStep1();
                        if (err) return toast.error(err);
                        setBuilderStep(2);
                      }}
                      className="flex-1 px-6 py-3 bg-primary text-primary-foreground rounded-xl font-bold hover:bg-primary/90 transition-all"
                      disabled={isSubmitting}
                    >
                      Next: Lessons
                    </button>
                  </div>
                </div>
              )}

              {builderStep === 2 && (
                <div className="space-y-5">
                  <div className="flex items-center justify-between">
                    <h4 className="text-lg font-black text-foreground flex items-center gap-2">
                      <ListPlus className="w-5 h-5 text-primary" />
                      Lessons
                    </h4>
                    <button
                      onClick={addLesson}
                      className="px-4 py-2 bg-primary/10 text-primary rounded-xl font-bold hover:bg-primary/15 transition-all flex items-center gap-2"
                    >
                      <Plus className="w-4 h-4" />
                      Add Lesson
                    </button>
                  </div>

                  <div className="space-y-4">
                    {draftCourse.lessons.map((lesson, idx) => (
                      <div
                        key={idx}
                        className="border border-border rounded-2xl p-4 sm:p-5 bg-muted/20"
                      >
                        <div className="flex items-start justify-between gap-3 mb-3">
                          <div>
                            <p className="text-sm text-muted-foreground font-semibold">
                              Lesson {idx + 1}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              Add content, video, key points, and quiz questions
                            </p>
                          </div>
                          <button
                            onClick={() => removeLesson(idx)}
                            disabled={draftCourse.lessons.length <= 1}
                            className="px-3 py-2 rounded-xl bg-destructive/10 text-destructive font-bold hover:bg-destructive/20 disabled:opacity-50"
                          >
                            Remove
                          </button>
                        </div>

                        <div className="grid sm:grid-cols-2 gap-3">
                          <div>
                            <label className="block text-sm font-semibold text-foreground mb-2">
                              Lesson Title *
                            </label>
                            <input
                              value={lesson.title}
                              onChange={(e) =>
                                updateLesson(idx, { title: e.target.value })
                              }
                              className="w-full px-4 py-3 bg-background rounded-xl border border-border text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                              placeholder="e.g., Variables and Data Types"
                            />
                          </div>

                          <div>
                            <label className="block text-sm font-semibold text-foreground mb-2">
                              Duration
                            </label>
                            <input
                              value={lesson.duration}
                              onChange={(e) =>
                                updateLesson(idx, { duration: e.target.value })
                              }
                              className="w-full px-4 py-3 bg-background rounded-xl border border-border text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                              placeholder="e.g., 15 min"
                            />
                          </div>
                        </div>

                        <div className="mt-3">
                          <label className="block text-sm font-semibold text-foreground mb-2">
                            Lesson Description
                          </label>
                          <textarea
                            value={lesson.description}
                            onChange={(e) =>
                              updateLesson(idx, { description: e.target.value })
                            }
                            className="w-full h-24 px-4 py-3 bg-background rounded-xl border border-border text-foreground focus:outline-none focus:ring-2 focus:ring-primary resize-none"
                            placeholder="What will students learn in this lesson?"
                          />
                        </div>

                        <div className="mt-4">
                          <label className="block text-sm font-semibold text-foreground mb-2">
                            Lesson Video (MP4)
                          </label>
                          <div className="flex flex-col sm:flex-row gap-3 sm:items-center">
                            <label className="flex-1 px-4 py-3 bg-background rounded-xl border border-border cursor-pointer hover:border-primary/40 transition-all flex items-center gap-3">
                              <Upload className="w-5 h-5 text-muted-foreground" />
                              <span className="text-sm text-foreground">
                                {lesson._localVideoFile
                                  ? lesson._localVideoFile.name
                                  : lesson.videoUrl
                                    ? "Video already uploaded"
                                    : "Choose MP4 file"}
                              </span>
                              <input
                                type="file"
                                accept="video/mp4"
                                className="hidden"
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  if (!file) return;

                                  if (file.type !== "video/mp4") {
                                    toast.error("Please upload an MP4 file");
                                    return;
                                  }

                                  if (file.size > MAX_VIDEO_SIZE_BYTES) {
                                    toast.error(
                                      `Video too large (max ${MAX_VIDEO_SIZE_MB}MB)`,
                                    );
                                    return;
                                  }

                                  updateLesson(idx, { _localVideoFile: file });
                                }}
                              />
                            </label>
                            <div className="text-xs text-muted-foreground">
                              Max {MAX_VIDEO_SIZE_MB}MB per video.
                            </div>
                          </div>
                        </div>

                        <div className="mt-5">
                          <div className="flex items-center justify-between mb-2">
                            <label className="text-sm font-semibold text-foreground flex items-center gap-2">
                              <Lightbulb className="w-4 h-4 text-primary" />
                              Key Points
                            </label>
                            <button
                              onClick={() => addKeyPoint(idx)}
                              className="text-sm font-bold text-primary hover:underline"
                              type="button"
                            >
                              + Add
                            </button>
                          </div>

                          <div className="space-y-2">
                            {(lesson.keyPoints || []).map((kp, kpi) => (
                              <div key={kpi} className="flex gap-2">
                                <input
                                  value={kp}
                                  onChange={(e) =>
                                    updateKeyPoint(idx, kpi, e.target.value)
                                  }
                                  placeholder="Key point..."
                                  className="flex-1 px-4 py-2.5 bg-background rounded-xl border border-border text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                                />
                                <button
                                  onClick={() => removeKeyPoint(idx, kpi)}
                                  className="px-3 py-2.5 rounded-xl bg-destructive/10 text-destructive font-bold hover:bg-destructive/20"
                                  type="button"
                                >
                                  X
                                </button>
                              </div>
                            ))}
                            {(lesson.keyPoints || []).length === 0 && (
                              <p className="text-xs text-muted-foreground">
                                No key points added.
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="mt-5">
                          <label className="text-sm font-semibold text-foreground flex items-center gap-2 mb-2">
                            <FileText className="w-4 h-4 text-primary" />
                            Transcript
                          </label>
                          <textarea
                            value={lesson.transcript}
                            onChange={(e) =>
                              updateLesson(idx, { transcript: e.target.value })
                            }
                            className="w-full h-28 px-4 py-3 bg-background rounded-xl border border-border text-foreground focus:outline-none focus:ring-2 focus:ring-primary resize-none"
                            placeholder="Paste lesson transcript here..."
                          />
                        </div>

                        <div className="mt-5">
                          <div className="flex items-center justify-between mb-2">
                            <label className="text-sm font-semibold text-foreground flex items-center gap-2">
                              <HelpCircle className="w-4 h-4 text-primary" />
                              Lesson Quiz
                            </label>
                            <button
                              onClick={() => addQuizQuestion(idx)}
                              className="text-sm font-bold text-primary hover:underline"
                              type="button"
                            >
                              + Add Question
                            </button>
                          </div>

                          <div className="grid sm:grid-cols-2 gap-3">
                            <div>
                              <label className="block text-xs text-muted-foreground mb-1">
                                Quiz title
                              </label>
                              <input
                                value={lesson.quiz?.title || ""}
                                onChange={(e) =>
                                  updateLesson(idx, {
                                    quiz: {
                                      ...(lesson.quiz || {}),
                                      title: e.target.value,
                                    },
                                  })
                                }
                                className="w-full px-4 py-2.5 bg-background rounded-xl border border-border text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                                placeholder="e.g., Basics Quiz"
                              />
                            </div>

                            <div>
                              <label className="block text-xs text-muted-foreground mb-1">
                                Time limit (seconds)
                              </label>
                              <input
                                type="number"
                                value={lesson.quiz?.timeLimit ?? 300}
                                onChange={(e) =>
                                  updateLesson(idx, {
                                    quiz: {
                                      ...(lesson.quiz || {}),
                                      timeLimit: Number(e.target.value || 300),
                                    },
                                  })
                                }
                                className="w-full px-4 py-2.5 bg-background rounded-xl border border-border text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                                placeholder="300"
                              />
                            </div>
                          </div>

                          <div className="mt-3">
                            <label className="block text-xs text-muted-foreground mb-1">
                              Quiz description (optional)
                            </label>
                            <input
                              value={lesson.quiz?.description || ""}
                              onChange={(e) =>
                                updateLesson(idx, {
                                  quiz: {
                                    ...(lesson.quiz || {}),
                                    description: e.target.value,
                                  },
                                })
                              }
                              className="w-full px-4 py-2.5 bg-background rounded-xl border border-border text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                              placeholder="Short quiz description"
                            />
                          </div>

                          <div className="grid sm:grid-cols-2 gap-3 mt-3">
                            <div>
                              <label className="block text-xs text-muted-foreground mb-1">
                                Passing score (%)
                              </label>
                              <input
                                type="number"
                                min={0}
                                max={100}
                                value={lesson.quiz?.passingScore ?? 70}
                                onChange={(e) =>
                                  updateLesson(idx, {
                                    quiz: {
                                      ...(lesson.quiz || {}),
                                      passingScore: Number(
                                        e.target.value || 70,
                                      ),
                                    },
                                  })
                                }
                                className="w-full px-4 py-2.5 bg-background rounded-xl border border-border text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                                placeholder="70"
                              />
                            </div>

                            <div>
                              <label className="block text-xs text-muted-foreground mb-1">
                                XP reward
                              </label>
                              <input
                                type="number"
                                min={0}
                                value={lesson.quiz?.xpReward ?? 100}
                                onChange={(e) =>
                                  updateLesson(idx, {
                                    quiz: {
                                      ...(lesson.quiz || {}),
                                      xpReward: Number(e.target.value || 100),
                                    },
                                  })
                                }
                                className="w-full px-4 py-2.5 bg-background rounded-xl border border-border text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                                placeholder="100"
                              />
                            </div>
                          </div>

                          <p className="text-[11px] text-muted-foreground mt-2">
                            Defaults: 300s time limit, 70% passing score, 100 XP
                            reward.
                          </p>

                          <div className="mt-3 space-y-3">
                            {(lesson.quiz?.questions || []).map((q, qIdx) => (
                              <div
                                key={qIdx}
                                className="rounded-2xl border border-border bg-background p-4"
                              >
                                <div className="flex items-start justify-between gap-2 mb-2">
                                  <p className="text-sm font-bold text-foreground">
                                    Question {qIdx + 1}
                                  </p>
                                  <button
                                    onClick={() =>
                                      removeQuizQuestion(idx, qIdx)
                                    }
                                    className="text-sm font-bold text-destructive hover:underline"
                                    type="button"
                                  >
                                    Remove
                                  </button>
                                </div>

                                <input
                                  value={q.question}
                                  onChange={(e) =>
                                    updateQuizQuestion(idx, qIdx, {
                                      question: e.target.value,
                                    })
                                  }
                                  className="w-full px-4 py-2.5 bg-muted rounded-xl border border-border text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                                  placeholder="Question..."
                                />

                                <div className="mt-3 grid sm:grid-cols-2 gap-2">
                                  {q.options.map((opt, optIdx) => (
                                    <input
                                      key={optIdx}
                                      value={opt}
                                      onChange={(e) => {
                                        const next = [...q.options];
                                        next[optIdx] = e.target.value;
                                        updateQuizQuestion(idx, qIdx, {
                                          options: next,
                                        });
                                      }}
                                      className="px-4 py-2.5 bg-muted rounded-xl border border-border text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                                      placeholder={`Option ${optIdx + 1}`}
                                    />
                                  ))}
                                </div>

                                <div className="mt-3 grid sm:grid-cols-2 gap-2">
                                  <select
                                    value={q.correctAnswer}
                                    onChange={(e) =>
                                      updateQuizQuestion(idx, qIdx, {
                                        correctAnswer: Number(e.target.value),
                                      })
                                    }
                                    className="px-4 py-2.5 bg-muted rounded-xl border border-border text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                                  >
                                    <option value={0}>Correct: Option 1</option>
                                    <option value={1}>Correct: Option 2</option>
                                    <option value={2}>Correct: Option 3</option>
                                    <option value={3}>Correct: Option 4</option>
                                  </select>

                                  <input
                                    value={q.explanation || ""}
                                    onChange={(e) =>
                                      updateQuizQuestion(idx, qIdx, {
                                        explanation: e.target.value,
                                      })
                                    }
                                    className="px-4 py-2.5 bg-muted rounded-xl border border-border text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                                    placeholder="Explanation (optional)"
                                  />
                                </div>
                              </div>
                            ))}

                            {(lesson.quiz?.questions || []).length === 0 && (
                              <p className="text-xs text-muted-foreground">
                                No quiz questions added for this lesson.
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="flex gap-3 pt-2">
                    <button
                      onClick={() => setBuilderStep(1)}
                      className="flex-1 px-6 py-3 bg-muted text-foreground rounded-xl font-bold hover:bg-muted/80 transition-all"
                      disabled={isSubmitting}
                    >
                      Back
                    </button>
                    <button
                      onClick={() => {
                        const err = validateLessons();
                        if (err) return toast.error(err);
                        setBuilderStep(3);
                      }}
                      className="flex-1 px-6 py-3 bg-primary text-primary-foreground rounded-xl font-bold hover:bg-primary/90 transition-all"
                      disabled={isSubmitting}
                    >
                      Next: Review
                    </button>
                  </div>
                </div>
              )}

              {builderStep === 3 && (
                <div className="space-y-5">
                  <div className="rounded-2xl border border-border p-5 bg-muted/20">
                    <h4 className="text-lg font-black text-foreground mb-1">
                      Final Review
                    </h4>
                    <p className="text-sm text-muted-foreground">
                      Please confirm your details before creating the course.
                    </p>

                    <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                      <div className="rounded-xl bg-background border border-border p-3">
                        <p className="text-muted-foreground">Title</p>
                        <p className="font-bold text-foreground">
                          {draftCourse.title || "-"}
                        </p>
                      </div>
                      <div className="rounded-xl bg-background border border-border p-3">
                        <p className="text-muted-foreground">Category</p>
                        <p className="font-bold text-foreground">
                          {draftCourse.category || "-"}
                        </p>
                      </div>
                      <div className="rounded-xl bg-background border border-border p-3">
                        <p className="text-muted-foreground">Difficulty</p>
                        <p className="font-bold text-foreground">
                          {draftCourse.difficulty || "-"}
                        </p>
                      </div>
                      <div className="rounded-xl bg-background border border-border p-3">
                        <p className="text-muted-foreground">Duration</p>
                        <p className="font-bold text-foreground">
                          {draftCourse.duration || "Self-paced"}
                        </p>
                      </div>
                    </div>

                    <div className="mt-4 rounded-xl bg-background border border-border p-3 text-sm space-y-1">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Lessons</span>
                        <span className="font-bold text-foreground">
                          {reviewStats.lessons}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">
                          Lessons with video selected
                        </span>
                        <span className="font-bold text-foreground">
                          {reviewStats.lessonsWithVideo}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">
                          Lessons with quiz
                        </span>
                        <span className="font-bold text-foreground">
                          {reviewStats.lessonsWithQuiz}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">
                          Total quiz questions
                        </span>
                        <span className="font-bold text-foreground">
                          {reviewStats.totalQuizQuestions}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex gap-3">
                    <button
                      onClick={() => setBuilderStep(2)}
                      className="flex-1 px-6 py-3 bg-muted text-foreground rounded-xl font-bold hover:bg-muted/80 transition-all"
                      disabled={isSubmitting}
                    >
                      Back
                    </button>
                    <button
                      onClick={handleCreateFullCourse}
                      className="flex-1 px-6 py-3 bg-gradient-to-r from-primary to-accent text-white rounded-xl font-bold hover:opacity-90 transition-all flex items-center justify-center gap-2 disabled:opacity-60"
                      disabled={isSubmitting}
                    >
                      {isSubmitting ? (
                        <>
                          <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                          Creating...
                        </>
                      ) : (
                        <>
                          <Save className="w-5 h-5" />
                          Create Course
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showEditModal && selectedCourse && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div
              className="bg-card rounded-2xl p-8 max-w-2xl w-full border border-border shadow-2xl max-h-[90vh] overflow-y-auto"
              initial={{ scale: 0.96, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.96, opacity: 0 }}
            >
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-2xl font-black text-foreground">
                  Edit Course
                </h3>
                <button
                  onClick={() => setShowEditModal(false)}
                  className="w-8 h-8 rounded-lg hover:bg-muted flex items-center justify-center transition-all"
                >
                  <X className="w-5 h-5 text-muted-foreground" />
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-foreground mb-2">
                    Course Title
                  </label>
                  <input
                    type="text"
                    value={selectedCourse.title}
                    onChange={(e) =>
                      setSelectedCourse({
                        ...selectedCourse,
                        title: e.target.value,
                      })
                    }
                    className="w-full px-4 py-3 bg-muted rounded-xl border border-border text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-foreground mb-2">
                    Description
                  </label>
                  <textarea
                    value={selectedCourse.description}
                    onChange={(e) =>
                      setSelectedCourse({
                        ...selectedCourse,
                        description: e.target.value,
                      })
                    }
                    className="w-full h-24 px-4 py-3 bg-muted rounded-xl border border-border text-foreground focus:outline-none focus:ring-2 focus:ring-primary resize-none"
                  />
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-semibold text-foreground mb-2">
                      Category
                    </label>
                    <select
                      value={selectedCourse.category}
                      onChange={(e) =>
                        setSelectedCourse({
                          ...selectedCourse,
                          category: e.target.value,
                        })
                      }
                      className="w-full px-4 py-3 bg-muted rounded-xl border border-border text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                    >
                      <option value="Web Development">Web Development</option>
                      <option value="Mobile Development">
                        Mobile Development
                      </option>
                      <option value="Data Science">Data Science</option>
                      <option value="AI & ML">AI & ML</option>
                      <option value="Cybersecurity">Cybersecurity</option>
                      <option value="Cloud Computing">Cloud Computing</option>
                      <option value="DevOps">DevOps</option>
                      <option value="Game Development">Game Development</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-foreground mb-2">
                      Level
                    </label>
                    <select
                      value={selectedCourse.difficulty}
                      onChange={(e) =>
                        setSelectedCourse({
                          ...selectedCourse,
                          difficulty: e.target.value,
                        })
                      }
                      className="w-full px-4 py-3 bg-muted rounded-xl border border-border text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                    >
                      <option value="Beginner">Beginner</option>
                      <option value="Intermediate">Intermediate</option>
                      <option value="Advanced">Advanced</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-foreground mb-2">
                    Duration
                  </label>
                  <input
                    type="text"
                    value={selectedCourse.duration}
                    onChange={(e) =>
                      setSelectedCourse({
                        ...selectedCourse,
                        duration: e.target.value,
                      })
                    }
                    className="w-full px-4 py-3 bg-muted rounded-xl border border-border text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>

                <div className="flex gap-3 pt-4">
                  <button
                    onClick={() => setShowEditModal(false)}
                    className="flex-1 px-6 py-3 bg-muted text-foreground rounded-xl font-bold hover:bg-muted/80 transition-all"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleSaveEdit}
                    className="flex-1 px-6 py-3 bg-primary text-primary-foreground rounded-xl font-bold hover:bg-primary/90 transition-all flex items-center justify-center gap-2"
                  >
                    <Save className="w-5 h-5" />
                    Save Changes
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default CourseManagement;
