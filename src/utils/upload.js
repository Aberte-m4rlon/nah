import multer from "multer";
import path from "path";

/**
 * Create a multer upload instance configured for the public/uploads directory.
 * @param {string} destinationDir - Absolute path to the uploads directory.
 * @returns {multer.Multer}
 */
export function createUploader(destinationDir) {
  const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, destinationDir),
    filename: (req, file, cb) => cb(null, Date.now() + "-" + file.originalname)
  });
  return multer({ storage });
}

/**
 * Default uploader pointing to <project_root>/public/uploads.
 */
export const upload = createUploader(path.join(process.cwd(), "public/uploads"));
