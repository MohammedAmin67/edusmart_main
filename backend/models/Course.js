import mongoose from "mongoose";

const quizQuestionSchema = new mongoose.Schema(
  {
    question: { type: String, required: true, trim: true },
    options: [
      {
        type: String,
        required: true,
        trim: true,
      },
    ],
    correctAnswer: { type: Number, required: true }, // index in options
    explanation: { type: String, default: "" },
  },
  { _id: true },
);

const lessonSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, default: "" },

    // Video (Cloudinary)
    videoUrl: { type: String, default: "" },
    videoPublicId: { type: String, default: "" }, // for cleanup
    duration: { type: String, default: "" }, // "15 min" or "00:15:00"
    order: { type: Number, default: 0 },

    // Content
    transcript: { type: String, default: "" },
    keyPoints: [{ type: String, default: "" }],

    // Quiz (per lesson)
    quiz: {
      title: { type: String, default: "" },
      description: { type: String, default: "" },
      timeLimit: { type: Number, default: 300 }, // seconds
      passingScore: { type: Number, default: 70 },
      xpReward: { type: Number, default: 100 },
      questions: [quizQuestionSchema],
    },
  },
  { _id: true },
);

const courseSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true },

    category: {
      type: String,
      required: true,
      enum: [
        "Web Development",
        "Mobile Development",
        "Data Science",
        "AI & ML",
        "Cybersecurity",
        "Cloud Computing",
        "DevOps",
        "Game Development",
        "Other",
      ],
    },

    difficulty: {
      type: String,
      required: true,
      enum: ["Beginner", "Intermediate", "Advanced"],
      default: "Beginner",
    },

    duration: { type: String, required: true }, // e.g. "8 weeks"

    // Thumbnail (Cloudinary)
    thumbnail: { type: String, default: "" },
    thumbnailPublicId: { type: String, default: "" },

    instructor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    instructorName: { type: String, required: true },

    enrolledStudents: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],

    lessons: [lessonSchema],

    isPublished: { type: Boolean, default: true },
  },
  { timestamps: true },
);

const Course = mongoose.model("Course", courseSchema);
export default Course;
