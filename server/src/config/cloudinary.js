import { v2 as cloudinary } from "cloudinary";

function getCloudinaryClient(mediaType = "Audio") {
  const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } =
    process.env;

  if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) {
    const error = new Error(
      `${mediaType} storage is not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET in the server environment.`,
    );
    error.status = 503;
    throw error;
  }

  cloudinary.config({
    cloud_name: CLOUDINARY_CLOUD_NAME,
    api_key: CLOUDINARY_API_KEY,
    api_secret: CLOUDINARY_API_SECRET,
    secure: true,
  });

  return cloudinary;
}

export async function uploadProfileImage(file) {
  const client = getCloudinaryClient("Profile photo");

  return new Promise((resolve, reject) => {
    const stream = client.uploader.upload_stream(
      {
        resource_type: "image",
        folder: "sound-stage/profiles",
        use_filename: true,
        unique_filename: true,
      },
      (error, result) => {
        if (error) {
          const storageError = new Error("Unable to store the profile photo.");
          storageError.status = 502;
          return reject(storageError);
        }
        if (!result?.secure_url) {
          const storageError = new Error("Profile photo storage returned an invalid response.");
          storageError.status = 502;
          return reject(storageError);
        }

        return resolve({ photoUrl: result.secure_url });
      },
    );

    stream.end(file.buffer);
  });
}

export async function deleteAudio(publicId) {
  const client = getCloudinaryClient();

  try {
    const result = await client.uploader.destroy(publicId, {
      resource_type: "video",
      invalidate: true,
    });
    if (result.result !== "ok" && result.result !== "not found") {
      throw new Error("Cloudinary did not confirm audio deletion.");
    }
  } catch {
    const error = new Error("Unable to delete the audio file from storage.");
    error.status = 502;
    throw error;
  }
}
