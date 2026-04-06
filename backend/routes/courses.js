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

// Public
router.get("/", getAllCourses);

// ✅ MUST be before "/:id"
router.get("/my-courses", auth, getCoursesByInstructor);

// Protected
router.post("/", auth, createCourse);
router.put("/:id", auth, updateCourse);
router.delete("/:id", auth, deleteCourse);
router.post("/:id/enroll", auth, enrollInCourse);

router.post(
  "/:id/thumbnail",
  auth,
  uploadImage.single("thumbnail"),
  uploadCourseThumbnail,
);

router.post(
  "/:id/lessons/:lessonId/video",
  auth,
  uploadVideo.single("video"),
  uploadLessonVideo,
);

// Single course (optional auth)
router.get("/:id", authOptional, getCourseById);

export default router;
