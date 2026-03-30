import React, { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  BookOpen,
  Clock,
  Star,
  TrendingUp,
  Play,
  Users,
  Search,
  GraduationCap,
  Target,
  Trophy,
  Video,
} from "lucide-react";
import { toast } from "react-hot-toast";
import courseService from "../../services/courseService";

// ================================
// OPTIONAL: Mock showcase data
// Enable via env: VITE_USE_MOCK_DATA=true
// ================================
// eslint-disable-next-line no-unused-vars
import { courses as mockCourses } from "../../data/mockData";

const CourseGrid = ({ setActiveTab, onSelectCourse }) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [selectedDifficulty, setSelectedDifficulty] = useState("all");

  // Enable mock data by env flag:
  //   VITE_USE_MOCK_DATA=true
  // Anything else (or missing) => use backend API
  const USE_MOCK_DATA =
    (import.meta.env.VITE_USE_MOCK_DATA || "").toString().toLowerCase() ===
    "true";

  // ================================
  // Backend courses (MongoDB via API)
  // ================================
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (USE_MOCK_DATA) {
      setLoading(false);
      return;
    }

    let mounted = true;

    const load = async () => {
      try {
        setLoading(true);
        const data = await courseService.getAllCourses();
        if (!mounted) return;
        setCourses(Array.isArray(data) ? data : []);
      } catch (e) {
        console.error("Failed to fetch courses:", e);
        toast.error(e?.msg || "Failed to load courses");
        if (!mounted) return;
        setCourses([]);
      } finally {
        if (mounted) setLoading(false);
      }
    };

    load();
    return () => {
      mounted = false;
    };
  }, [USE_MOCK_DATA]);

  // ==========================================
  // Choose data source (API vs mock showcase)
  // ==========================================
  const allCourses = useMemo(() => {
    return USE_MOCK_DATA ? mockCourses || [] : courses || [];
  }, [USE_MOCK_DATA, courses]);

  // NOTE:
  // Backend courses currently do NOT include `progress` or `estimatedTime`.
  // So these are only meaningful when mock data is enabled.
  const inProgressCourses = useMemo(() => {
    if (!USE_MOCK_DATA) return [];
    return (allCourses || []).filter((c) => c.progress > 0 && c.progress < 100);
  }, [USE_MOCK_DATA, allCourses]);

  const completedCourses = useMemo(() => {
    if (!USE_MOCK_DATA) return [];
    return (allCourses || []).filter((c) => c.progress === 100);
  }, [USE_MOCK_DATA, allCourses]);

  // Get unique categories
  const categories = useMemo(() => {
    const unique = new Set(
      (allCourses || []).map((c) => c.category).filter(Boolean),
    );
    return ["all", ...Array.from(unique)];
  }, [allCourses]);

  // Filter courses
  const filteredCourses = useMemo(() => {
    return (allCourses || []).filter((course) => {
      const title = (course.title || "").toLowerCase();
      const desc = (course.description || "").toLowerCase();

      const matchesSearch =
        title.includes(searchQuery.toLowerCase()) ||
        desc.includes(searchQuery.toLowerCase());

      const matchesCategory =
        selectedCategory === "all" || course.category === selectedCategory;

      const matchesDifficulty =
        selectedDifficulty === "all" ||
        (course.difficulty || "").toLowerCase() ===
          selectedDifficulty.toLowerCase();

      return matchesSearch && matchesCategory && matchesDifficulty;
    });
  }, [allCourses, searchQuery, selectedCategory, selectedDifficulty]);

  // Calculate overall progress
  const calculateOverallProgress = () => {
    if (!allCourses.length) return 0;

    // Only works for mock data (backend doesn't have progress yet)
    if (!USE_MOCK_DATA) return 0;

    const totalProgress = (allCourses || []).reduce(
      (sum, c) => sum + (c.progress || 0),
      0,
    );
    return Math.round(totalProgress / allCourses.length);
  };

  // Total study time
  const getTotalStudyTime = () => {
    // Only mock data has estimatedTime currently
    if (!USE_MOCK_DATA) return 0;
    return (allCourses || []).reduce(
      (sum, c) => sum + (c.estimatedTime || 0),
      0,
    );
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
    <div className="min-h-screen bg-background transition-colors duration-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 sm:pt-6 lg:pt-8 pb-8 space-y-6 sm:space-y-8">
        {/* Header */}
        <motion.div
          className="space-y-1"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black text-foreground">
            My <span className="gradient-text">Courses</span>
          </h1>
          <p className="text-sm sm:text-base text-muted-foreground font-medium">
            Continue your learning journey and explore new courses
          </p>

          {/* Tiny indicator (optional) */}
          <p className="text-xs text-muted-foreground mt-2">
            Data source:{" "}
            <span className="font-bold text-foreground">
              {USE_MOCK_DATA ? "Mock showcase" : "MongoDB (API)"}
            </span>
          </p>
        </motion.div>

        {/* Stats Overview Card */}
        <motion.div
          className="bg-gradient-to-br from-primary/10 via-accent/5 to-primary/5 rounded-2xl p-6 sm:p-8 border border-border shadow-lg relative overflow-hidden"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <div className="absolute top-0 right-0 w-64 h-64 bg-primary/5 rounded-full blur-3xl" />
          <div className="absolute bottom-0 left-0 w-64 h-64 bg-accent/5 rounded-full blur-3xl" />

          <div className="relative z-10">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center">
                <GraduationCap className="w-6 h-6 text-primary" />
              </div>
              <div>
                <h2 className="text-xl font-black text-foreground">
                  Learning Overview
                </h2>
                <p className="text-sm text-muted-foreground">
                  Your course statistics at a glance
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Total Courses */}
              <div className="p-4 rounded-xl bg-card/50 border border-border">
                <div className="flex items-center gap-3 mb-2">
                  <BookOpen className="w-5 h-5 text-primary" />
                  <p className="text-xs font-semibold text-muted-foreground">
                    Enrolled
                  </p>
                </div>
                <p className="text-3xl font-black text-foreground">
                  {allCourses.length}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  Total courses
                </p>
              </div>

              {/* In Progress */}
              <div className="p-4 rounded-xl bg-card/50 border border-border">
                <div className="flex items-center gap-3 mb-2">
                  <TrendingUp className="w-5 h-5 text-warning" />
                  <p className="text-xs font-semibold text-muted-foreground">
                    Active
                  </p>
                </div>
                <p className="text-3xl font-black text-foreground">
                  {inProgressCourses.length}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  In progress
                </p>
              </div>

              {/* Completed */}
              <div className="p-4 rounded-xl bg-card/50 border border-border">
                <div className="flex items-center gap-3 mb-2">
                  <Trophy className="w-5 h-5 text-success" />
                  <p className="text-xs font-semibold text-muted-foreground">
                    Completed
                  </p>
                </div>
                <p className="text-3xl font-black text-foreground">
                  {completedCourses.length}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  Finished courses
                </p>
              </div>

              {/* Overall Progress */}
              <div className="p-4 rounded-xl bg-card/50 border border-border">
                <div className="flex items-center gap-3 mb-2">
                  <Target className="w-5 h-5 text-accent" />
                  <p className="text-xs font-semibold text-muted-foreground">
                    Progress
                  </p>
                </div>
                <p className="text-3xl font-black text-foreground">
                  {calculateOverallProgress()}%
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  Overall completion
                </p>
              </div>
            </div>

            {/* Progress Bar */}
            <div className="mt-6">
              <div className="flex justify-between text-sm mb-2">
                <span className="text-muted-foreground font-semibold">
                  Total Learning Progress
                </span>
                <span className="text-primary font-bold">
                  {calculateOverallProgress()}%
                </span>
              </div>
              <div className="h-3 bg-muted rounded-full overflow-hidden">
                <motion.div
                  className="h-full bg-gradient-to-r from-primary via-accent to-primary rounded-full"
                  initial={{ width: 0 }}
                  animate={{ width: `${calculateOverallProgress()}%` }}
                  transition={{ duration: 1.5, delay: 0.3 }}
                >
                  <div className="h-full w-full bg-gradient-to-r from-transparent via-white/20 to-transparent animate-shimmer" />
                </motion.div>
              </div>
              <div className="flex justify-between text-xs text-muted-foreground mt-2">
                <span>
                  {USE_MOCK_DATA
                    ? `${getTotalStudyTime()} hours of content`
                    : "—"}
                </span>
                <span>
                  {completedCourses.length}/{allCourses.length} courses
                  completed
                </span>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Search & Filters */}
        <motion.div
          className="bg-card rounded-2xl p-6 border border-border shadow-lg"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <div className="space-y-4">
            {/* Search Bar */}
            <div className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search courses..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-12 pr-4 py-3 rounded-xl bg-background border border-border focus:ring-2 focus:ring-primary focus:border-primary transition outline-none text-foreground placeholder:text-muted-foreground"
              />
            </div>

            {/* Filters */}
            <div className="flex flex-col sm:flex-row gap-4">
              {/* Category Filter */}
              <div className="flex-1">
                <label className="block text-sm font-semibold text-foreground mb-2">
                  Category
                </label>
                <div className="flex flex-wrap gap-2">
                  {categories.map((category) => (
                    <button
                      key={category}
                      onClick={() => setSelectedCategory(category)}
                      className={`px-4 py-2 rounded-xl font-semibold text-sm transition-all duration-300 ${
                        selectedCategory === category
                          ? "bg-primary text-primary-foreground shadow-md"
                          : "bg-muted text-muted-foreground hover:bg-muted/80"
                      }`}
                    >
                      {category === "all"
                        ? "All"
                        : category.charAt(0).toUpperCase() + category.slice(1)}
                    </button>
                  ))}
                </div>
              </div>

              {/* Difficulty Filter */}
              <div className="flex-1">
                <label className="block text-sm font-semibold text-foreground mb-2">
                  Difficulty
                </label>
                <div className="flex flex-wrap gap-2">
                  {["all", "Beginner", "Intermediate", "Advanced"].map(
                    (difficulty) => (
                      <button
                        key={difficulty}
                        onClick={() => setSelectedDifficulty(difficulty)}
                        className={`px-4 py-2 rounded-xl font-semibold text-sm transition-all duration-300 ${
                          selectedDifficulty === difficulty
                            ? "bg-primary text-primary-foreground shadow-md"
                            : "bg-muted text-muted-foreground hover:bg-muted/80"
                        }`}
                      >
                        {difficulty === "all" ? "All" : difficulty}
                      </button>
                    ),
                  )}
                </div>
              </div>
            </div>

            {/* Results Count */}
            <div className="text-sm text-muted-foreground">
              Showing{" "}
              <span className="font-bold text-foreground">
                {filteredCourses.length}
              </span>{" "}
              of{" "}
              <span className="font-bold text-foreground">
                {allCourses.length}
              </span>{" "}
              courses
            </div>
          </div>
        </motion.div>

        {/* Continue Learning Section (mock only) */}
        {USE_MOCK_DATA && inProgressCourses.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
          >
            <h2 className="text-xl sm:text-2xl font-black text-foreground mb-4 flex items-center gap-2">
              <TrendingUp className="w-6 h-6 text-primary" />
              Continue Learning
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {inProgressCourses.slice(0, 2).map((course, index) => (
                <CourseCard
                  key={course.id}
                  course={course}
                  useMock
                  onSelectCourse={onSelectCourse}
                  index={index}
                />
              ))}
            </div>
          </motion.div>
        )}

        {/* All Courses Grid */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
        >
          <h2 className="text-xl sm:text-2xl font-black text-foreground mb-4 flex items-center gap-2">
            <BookOpen className="w-6 h-6 text-primary" />
            All Courses
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredCourses.map((course, index) => (
              <CourseCard
                key={course._id || course.id || `${course.title}-${index}`}
                course={course}
                useMock={USE_MOCK_DATA}
                onSelectCourse={onSelectCourse}
                index={index}
              />
            ))}
          </div>
        </motion.div>

        {/* Empty State */}
        {filteredCourses.length === 0 && (
          <motion.div
            className="text-center py-20"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <div className="w-24 h-24 bg-muted rounded-full flex items-center justify-center mx-auto mb-6">
              <BookOpen className="w-12 h-12 text-muted-foreground" />
            </div>
            <h3 className="text-2xl font-black text-foreground mb-2">
              No Courses Found
            </h3>
            <p className="text-muted-foreground mb-6">
              Try adjusting your search or filters
            </p>
            <button
              onClick={() => {
                setSearchQuery("");
                setSelectedCategory("all");
                setSelectedDifficulty("all");
              }}
              className="px-6 py-3 bg-primary text-primary-foreground rounded-xl font-bold hover:scale-105 transition-all duration-300 shadow-md"
            >
              Reset Filters
            </button>
          </motion.div>
        )}
      </div>
    </div>
  );
};

const CourseCard = ({ course, onSelectCourse, index, useMock = false }) => {
  const difficultyConfig = {
    Beginner: { bg: "bg-success/10", text: "text-success" },
    Intermediate: { bg: "bg-warning/10", text: "text-warning" },
    Advanced: { bg: "bg-destructive/10", text: "text-destructive" },
  };

  const difficulty =
    difficultyConfig[course.difficulty] || difficultyConfig.Beginner;

  const lessonsCount = Array.isArray(course.lessons)
    ? course.lessons.length
    : course.totalLessons || 0;

  const enrolledCount = Array.isArray(course.enrolledStudents)
    ? course.enrolledStudents.length
    : course.studentsEnrolled || 0;

  const courseId = useMock ? course.id : course._id;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05 }}
      whileHover={{ y: -8 }}
      className="bg-card rounded-2xl p-6 border border-border hover:border-primary/30 transition-all duration-300 hover:shadow-xl cursor-pointer"
      onClick={() => onSelectCourse(courseId)}
    >
      <div className="space-y-4">
        {/* Thumbnail */}
        <div className="h-40 rounded-xl overflow-hidden border border-border bg-muted flex items-center justify-center">
          {course.thumbnail ? (
            <img
              src={course.thumbnail}
              alt={course.title}
              className="w-full h-full object-cover"
              loading="lazy"
            />
          ) : (
            <Video className="w-12 h-12 text-muted-foreground opacity-60" />
          )}
        </div>

        {/* Header */}
        <div className="flex-1">
          <h3 className="text-lg font-black text-foreground mb-2 line-clamp-2">
            {course.title}
          </h3>
          <p className="text-sm text-muted-foreground line-clamp-2">
            {course.description}
          </p>
        </div>

        {/* Meta */}
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`px-3 py-1 rounded-full text-xs font-bold ${difficulty.bg} ${difficulty.text}`}
          >
            {course.difficulty}
          </span>
          <span className="px-3 py-1 rounded-full text-xs font-semibold bg-muted text-muted-foreground">
            {course.category}
          </span>
        </div>

        {/* Stats */}
        <div className="flex items-center gap-4 text-sm text-muted-foreground">
          <div className="flex items-center gap-1">
            <BookOpen className="w-4 h-4" />
            <span>{lessonsCount} lessons</span>
          </div>
          <div className="flex items-center gap-1">
            <Clock className="w-4 h-4" />
            <span>{course.duration}</span>
          </div>
          <div className="flex items-center gap-1">
            <Users className="w-4 h-4" />
            <span>
              {useMock
                ? `${(enrolledCount / 1000).toFixed(1)}k`
                : enrolledCount}
            </span>
          </div>
        </div>

        {/* Rating (keep UI consistent; backend doesn't have rating) */}
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1">
            {[...Array(5)].map((_, i) => (
              <Star key={i} className="w-4 h-4 text-muted-foreground/60" />
            ))}
          </div>
          <span className="text-sm font-bold text-foreground">—</span>
        </div>

        {/* Action */}
        <button
          type="button"
          className="w-full px-6 py-3 rounded-xl font-bold transition-all duration-300 flex items-center justify-center gap-2 bg-primary text-primary-foreground hover:bg-primary/90 hover:scale-105 shadow-md"
          onClick={(e) => {
            e.stopPropagation();
            onSelectCourse(courseId);
          }}
        >
          <Play className="w-5 h-5" />
          Start Course
        </button>

        {/* Instructor */}
        <div className="flex items-center gap-3 pt-4 border-t border-border">
          <div className="w-8 h-8 bg-gradient-to-br from-primary to-accent rounded-full flex items-center justify-center">
            <span className="text-xs font-bold text-white">
              {(course.instructorName || course.instructor || "I").charAt(0)}
            </span>
          </div>
          <div className="flex-1">
            <p className="text-xs text-muted-foreground">Instructor</p>
            <p className="text-sm font-semibold text-foreground">
              {course.instructorName || course.instructor || "Faculty"}
            </p>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

export default CourseGrid;
