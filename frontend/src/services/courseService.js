import API from "../api/axios";

const courseService = {
  // =========================
  // Student-facing endpoints
  // =========================

  // Get all published courses (student)
  getAllCourses: async () => {
    try {
      const response = await API.get("/courses");
      return response.data;
    } catch (error) {
      throw error.response?.data || { msg: "Failed to fetch courses" };
    }
  },

  // Get single course by ID (student)
  getCourseById: async (courseId) => {
    try {
      const response = await API.get(`/courses/${courseId}`);
      return response.data;
    } catch (error) {
      throw error.response?.data || { msg: "Failed to fetch course" };
    }
  },

  // Enroll in course (student)
  enrollInCourse: async (courseId) => {
    try {
      const response = await API.post(`/courses/${courseId}/enroll`);
      return response.data;
    } catch (error) {
      throw error.response?.data || { msg: "Failed to enroll in course" };
    }
  },

  // =========================
  // Faculty endpoints
  // =========================

  // Get courses by instructor (faculty)
  getMyCourses: async () => {
    try {
      const response = await API.get("/courses/my-courses");
      return response.data;
    } catch (error) {
      throw error.response?.data || { msg: "Failed to fetch your courses" };
    }
  },

  // Create new course (faculty)
  createCourse: async (courseData) => {
    try {
      const response = await API.post("/courses", courseData);
      return response.data;
    } catch (error) {
      throw error.response?.data || { msg: "Failed to create course" };
    }
  },

  // Update course (faculty)
  updateCourse: async (courseId, courseData) => {
    try {
      const response = await API.put(`/courses/${courseId}`, courseData);
      return response.data;
    } catch (error) {
      throw error.response?.data || { msg: "Failed to update course" };
    }
  },

  // Delete course (faculty)
  deleteCourse: async (courseId) => {
    try {
      const response = await API.delete(`/courses/${courseId}`);
      return response.data;
    } catch (error) {
      throw error.response?.data || { msg: "Failed to delete course" };
    }
  },

  // Upload course thumbnail (faculty) -> POST /api/courses/:id/thumbnail
  uploadThumbnail: async (courseId, file) => {
    try {
      const formData = new FormData();
      formData.append("thumbnail", file);

      const response = await API.post(
        `/courses/${courseId}/thumbnail`,
        formData,
        {
          headers: { "Content-Type": "multipart/form-data" },
        },
      );

      return response.data;
    } catch (error) {
      throw error.response?.data || { msg: "Failed to upload thumbnail" };
    }
  },

  // Upload lesson video (faculty) -> POST /api/courses/:id/lessons/:lessonId/video
  uploadLessonVideo: async (courseId, lessonId, file) => {
    try {
      const formData = new FormData();
      // backend expects uploadVideo.single("video")
      formData.append("video", file);

      const response = await API.post(
        `/courses/${courseId}/lessons/${lessonId}/video`,
        formData,
        {
          headers: { "Content-Type": "multipart/form-data" },
        },
      );

      return response.data;
    } catch (error) {
      throw error.response?.data || { msg: "Failed to upload lesson video" };
    }
  },
};

export default courseService;
