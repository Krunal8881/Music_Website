import multer from "multer";
import { fileTypeFromBuffer } from "file-type";

const MAX_FILE_SIZE = 20 * 1024 * 1024;
const acceptedMimeTypes = {
  mp3: ["audio/mpeg", "audio/mp3"],
  wav: ["audio/wav", "audio/x-wav", "audio/wave", "audio/vnd.wave"],
};

function getHttpError(message, status = 400) {
  const error = new Error(message);
  error.status = status;
  return error;
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_FILE_SIZE,
    files: 1,
    fields: 3,
    parts: 4,
  },
  fileFilter(_request, file, callback) {
    const extension = file.originalname.split(".").pop()?.toLowerCase();
    const validTypes = acceptedMimeTypes[extension];

    if (!validTypes || !validTypes.includes(file.mimetype.toLowerCase())) {
      return callback(getHttpError("Only MP3 and WAV audio files are allowed."));
    }

    return callback(null, true);
  },
});

export default function uploadAudioFile(request, response, next) {
  upload.single("audio")(request, response, async (error) => {
    if (error) return next(error);
    if (!request.file) {
      return next(getHttpError("Choose an MP3 or WAV audio file."));
    }

    try {
      const detectedType = await fileTypeFromBuffer(request.file.buffer);
      const extension = request.file.originalname.split(".").pop()?.toLowerCase();

      if (!detectedType || detectedType.ext !== extension) {
        return next(getHttpError("The uploaded file is not a valid MP3 or WAV audio file."));
      }

      return next();
    } catch (validationError) {
      return next(validationError);
    }
  });
}

export function uploadAudioIfPresent(request, response, next) {
  upload.single("audio")(request, response, async (error) => {
    if (error) return next(error);
    if (!request.file) return next();

    try {
      const detectedType = await fileTypeFromBuffer(request.file.buffer);
      const extension = request.file.originalname.split(".").pop()?.toLowerCase();

      if (!detectedType || detectedType.ext !== extension) {
        return next(getHttpError("The uploaded file is not a valid MP3 or WAV audio file."));
      }

      return next();
    } catch (validationError) {
      return next(validationError);
    }
  });
}
