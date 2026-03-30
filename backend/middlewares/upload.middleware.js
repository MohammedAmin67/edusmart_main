import multer from "multer";

// Use disk storage because your controller uses `file.path` for cloudinary upload
// (Cloudinary uploader.upload expects a file path)
const storage = multer.diskStorage({});

const imageFileFilter = (req, file, cb) => {
  if (!file.mimetype?.startsWith("image/")) {
    return cb(new Error("Only image files are allowed"), false);
  }
  cb(null, true);
};

const videoFileFilter = (req, file, cb) => {
  // Accept mp4 + common video mimetypes
  const ok =
    file.mimetype === "video/mp4" ||
    file.mimetype === "video/quicktime" ||
    file.mimetype?.startsWith("video/");
  if (!ok) {
    return cb(
      new Error("Only video files are allowed (mp4 recommended)"),
      false,
    );
  }
  cb(null, true);
};

export const uploadImage = multer({
  storage,
  fileFilter: imageFileFilter,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
});

export const uploadVideo = multer({
  storage,
  fileFilter: videoFileFilter,
  limits: { fileSize: 250 * 1024 * 1024 }, // 250MB (adjust as you want)
});
