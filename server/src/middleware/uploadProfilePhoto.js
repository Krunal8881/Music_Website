import multer from "multer";
import { fileTypeFromBuffer } from "file-type";

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const acceptedMimeTypes = ["image/jpeg", "image/png", "image/webp"];
const acceptedExtensions = ["jpg", "jpeg", "png", "webp"];

function getHttpError(message, status = 400) {
  const error = new Error(message);
  error.status = status;
  return error;
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_SIZE, files: 1, fields: 0, parts: 1 },
  fileFilter(_request, file, callback) {
    const extension = file.originalname.split(".").pop()?.toLowerCase();
    if (
      !acceptedExtensions.includes(extension) ||
      !acceptedMimeTypes.includes(file.mimetype.toLowerCase())
    ) {
      return callback(getHttpError("Choose a JPG, PNG, or WebP image."));
    }

    return callback(null, true);
  },
});

export default function uploadProfilePhoto(request, response, next) {
  upload.single("photo")(request, response, async (error) => {
    if (error) return next(error);
    if (!request.file) {
      return next(getHttpError("Choose a profile photo."));
    }

    try {
      const detectedType = await fileTypeFromBuffer(request.file.buffer);
      const extension = request.file.originalname.split(".").pop()?.toLowerCase();
      const normalizedExtension = extension === "jpeg" ? "jpg" : extension;

      if (
        !detectedType ||
        !acceptedMimeTypes.includes(detectedType.mime) ||
        (detectedType.ext === "jpg" ? "jpg" : detectedType.ext) !== normalizedExtension
      ) {
        return next(getHttpError("The uploaded file is not a valid JPG, PNG, or WebP image."));
      }

      return next();
    } catch (validationError) {
      return next(validationError);
    }
  });
}
