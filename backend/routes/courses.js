import express from "express";
import auth from "../middlewares/auth.middleware.js";
import authOptional from "../middlewares/authOptional.middleware.js";
import {
  getAllCourses,
  getCoursesByInstructor,
  getCourseById,
  createCourse,
  updateCourse,
  deleteCourse,
  enrollInCourse,
  uploadCourseThumbnail,
  uploadLessonVideo,
} from "../controllers/courseController.js";
import { uploadImage, uploadVideo } from "../middlewares/upload.middleware.js";

const router = express.Router();

// =====================
// Public routes (student)
// =====================
router.get("/", getAllCourses);

// Single course view (public with optional auth)
// - students can view published
// - course owner (faculty) can also view drafts if logged in (handled in controller)
router.get("/:id", authOptional, getCourseById);

// =====================
// Protected routes (faculty + logged-in users)
// =====================
router.get("/my-courses", auth, getCoursesByInstructor);

router.post("/", auth, createCourse);
router.put("/:id", auth, updateCourse);
router.delete("/:id", auth, deleteCourse);

// Student enroll (requires login)
router.post("/:id/enroll", auth, enrollInCourse);

// Upload thumbnail (image)
router.post(
  "/:id/thumbnail",
  auth,
  uploadImage.single("thumbnail"),
  uploadCourseThumbnail,
);

// Upload lesson video (mp4/video)
router.post(
  "/:id/lessons/:lessonId/video",
  auth,
  uploadVideo.single("video"),
  uploadLessonVideo,
);

export default router;
