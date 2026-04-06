import Course from "../models/Course.js";
import User from "../models/User.js";
import cloudinary from "../config/cloudinary.js";

// Helpers
function assertFaculty(req, res) {
  if (!req.user?.id) {
    res.status(401).json({ msg: "Unauthorized" });
    return false;
  }
  if (req.user.role !== "faculty") {
    res.status(403).json({ msg: "Only faculty can perform this action" });
    return false;
  }
  return true;
}

async function assertOwnCourse(req, res, courseId) {
  const course = await Course.findById(courseId);
  if (!course) {
    res.status(404).json({ msg: "Course not found" });
    return null;
  }
  if (course.instructor.toString() !== req.user.id) {
    res.status(403).json({ msg: "You can only modify your own courses" });
    return null;
  }
  return course;
}

// Get all published courses (student view)
export const getAllCourses = async (req, res) => {
  try {
    const courses = await Course.find({ isPublished: true })
      .populate("instructor", "name email")
      .sort({ createdAt: -1 });

    res.json(courses);
  } catch (error) {
    res.status(500).json({ msg: "Server error", error: error.message });
  }
};

// Get single course by id (student view)
export const getCourseById = async (req, res) => {
  try {
    const course = await Course.findById(req.params.id).populate(
      "instructor",
      "name email",
    );

    if (!course) return res.status(404).json({ msg: "Course not found" });

    // If draft, hide from students; allow instructor to see drafts
    if (!course.isPublished) {
      if (!req.user || course.instructor.toString() !== req.user.id) {
        return res.status(404).json({ msg: "Course not found" });
      }
    }

    return res.json(course);
  } catch (error) {
    return res.status(500).json({ msg: "Server error", error: error.message });
  }
};

// Get courses by instructor (faculty)
export const getCoursesByInstructor = async (req, res) => {
  try {
    const courses = await Course.find({ instructor: req.user.id }).sort({
      createdAt: -1,
    });
    res.json(courses);
  } catch (error) {
    res.status(500).json({ msg: "Server error", error: error.message });
  }
};

// Create new course (faculty)
export const createCourse = async (req, res) => {
  try {
    if (!assertFaculty(req, res)) return;

    const { title, description, category, difficulty, duration, lessons } =
      req.body;

    if (!title || !description || !category) {
      return res.status(400).json({ msg: "Missing required fields" });
    }

    const instructor = await User.findById(req.user.id);
    if (!instructor) {
      return res.status(401).json({ msg: "User not found" });
    }

    const course = new Course({
      title,
      description,
      category,
      difficulty: difficulty || "Beginner",
      duration: duration || "Self-paced",
      instructor: req.user.id,
      instructorName: instructor.name,
      lessons: Array.isArray(lessons) ? lessons : [],
      isPublished: true,
    });

    await course.save();

    res.status(201).json({
      msg: "Course created successfully",
      course,
    });
  } catch (error) {
    res.status(500).json({ msg: "Server error", error: error.message });
  }
};

// Update course (faculty owner)
export const updateCourse = async (req, res) => {
  try {
    if (!assertFaculty(req, res)) return;

    const { id } = req.params;
    const course = await assertOwnCourse(req, res, id);
    if (!course) return;

    const allowed = [
      "title",
      "description",
      "category",
      "difficulty",
      "duration",
      "lessons",
      "isPublished",
    ];

    const updates = {};
    for (const key of allowed) {
      if (req.body[key] !== undefined) updates[key] = req.body[key];
    }

    const updatedCourse = await Course.findByIdAndUpdate(id, updates, {
      new: true,
      runValidators: true,
    });

    res.json({
      msg: "Course updated successfully",
      course: updatedCourse,
    });
  } catch (error) {
    res.status(500).json({ msg: "Server error", error: error.message });
  }
};

// Delete course (faculty owner)
export const deleteCourse = async (req, res) => {
  try {
    if (!assertFaculty(req, res)) return;

    const { id } = req.params;
    const course = await assertOwnCourse(req, res, id);
    if (!course) return;

    // Cleanup cloudinary resources if present
    try {
      if (course.thumbnailPublicId) {
        await cloudinary.uploader.destroy(course.thumbnailPublicId);
      }
      if (Array.isArray(course.lessons)) {
        for (const lesson of course.lessons) {
          if (lesson.videoPublicId) {
            await cloudinary.uploader.destroy(lesson.videoPublicId, {
              resource_type: "video",
            });
          }
        }
      }
    } catch {
      // ignore cleanup errors
    }

    await Course.findByIdAndDelete(id);
    res.json({ msg: "Course deleted successfully" });
  } catch (error) {
    res.status(500).json({ msg: "Server error", error: error.message });
  }
};

// Enroll student in course
export const enrollInCourse = async (req, res) => {
  try {
    const { id } = req.params;
    const course = await Course.findById(id);
    if (!course) return res.status(404).json({ msg: "Course not found" });

    if (course.enrolledStudents.includes(req.user.id)) {
      return res.status(400).json({ msg: "Already enrolled in this course" });
    }

    course.enrolledStudents.push(req.user.id);
    await course.save();

    res.json({ msg: "Enrolled successfully", course });
  } catch (error) {
    res.status(500).json({ msg: "Server error", error: error.message });
  }
};

// Upload course thumbnail (image)
export const uploadCourseThumbnail = async (req, res) => {
  try {
    if (!assertFaculty(req, res)) return;

    const { id } = req.params;
    const course = await assertOwnCourse(req, res, id);
    if (!course) return;

    const file = req.file;
    if (!file) return res.status(400).json({ msg: "No thumbnail provided" });

    // delete old thumbnail if exists
    try {
      if (course.thumbnailPublicId) {
        await cloudinary.uploader.destroy(course.thumbnailPublicId);
      }
    } catch {}

    const uploadRes = await cloudinary.uploader.upload_large(file.path, {
      folder: "edusmart/lesson-videos",
      resource_type: "video",
      chunk_size: 6 * 1024 * 1024, // 6MB chunks
      timeout: 120000,
    });

    course.thumbnail = uploadRes.secure_url;
    course.thumbnailPublicId = uploadRes.public_id;
    await course.save();

    return res.json({
      msg: "Thumbnail uploaded",
      thumbnail: course.thumbnail,
      course,
    });
  } catch (error) {
    return res.status(500).json({ msg: "Server error", error: error.message });
  }
};

// Upload lesson video (mp4)
export const uploadLessonVideo = async (req, res) => {
  try {
    if (!assertFaculty(req, res)) return;

    const { id, lessonId } = req.params;
    const course = await assertOwnCourse(req, res, id);
    if (!course) return;

    const lesson = course.lessons.id(lessonId);
    if (!lesson) return res.status(404).json({ msg: "Lesson not found" });

    const file = req.file;
    if (!file) return res.status(400).json({ msg: "No video provided" });

    // delete old video if exists (non-blocking)
    try {
      if (lesson.videoPublicId) {
        await cloudinary.uploader.destroy(lesson.videoPublicId, {
          resource_type: "video",
        });
      }
    } catch (destroyErr) {
      console.warn("Old video cleanup failed:", destroyErr?.message);
    }

    // Use chunked upload for large files (prevents provider-side 413 in many cases)
    const uploadLargeToCloudinary = (filePath) =>
      new Promise((resolve, reject) => {
        cloudinary.uploader.upload_large(
          filePath,
          {
            folder: "edusmart/lesson-videos",
            resource_type: "video",
            chunk_size: 6 * 1024 * 1024, // 6MB chunks
            timeout: 120000,
          },
          (err, result) => {
            if (err) return reject(err);
            resolve(result);
          },
        );
      });

    const uploadRes = await uploadLargeToCloudinary(file.path);

    lesson.videoUrl = uploadRes.secure_url;
    lesson.videoPublicId = uploadRes.public_id;
    await course.save();

    return res.json({
      msg: "Lesson video uploaded",
      lessonId,
      videoUrl: lesson.videoUrl,
      course,
    });
  } catch (error) {
    console.error("uploadLessonVideo error:", {
      message: error?.message,
      name: error?.name,
      code: error?.code,
      http_code: error?.http_code,
    });

    if (error?.code === "LIMIT_FILE_SIZE") {
      return res
        .status(413)
        .json({ msg: "Video too large. Max allowed is 250MB." });
    }

    if (error?.http_code === 413) {
      return res.status(413).json({
        msg: "Video upload rejected due to size limits. Please compress and retry.",
      });
    }

    if (
      String(error?.message || "")
        .toLowerCase()
        .includes("timeout") ||
      String(error?.message || "")
        .toLowerCase()
        .includes("timed out")
    ) {
      return res.status(504).json({
        msg: "Video upload timed out. Please retry with a smaller video.",
      });
    }

    return res.status(500).json({
      msg: "Video upload failed",
      error: error?.message || "Unknown upload error",
    });
  }
};
