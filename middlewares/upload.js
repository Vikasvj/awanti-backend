import multer from "multer";

const storage = multer.memoryStorage();

export const upload = multer({
  storage,
  limits: {
    files: 2, // max 2 files
    fileSize: 3 * 1024 * 1024, // 5MB
  },
});
