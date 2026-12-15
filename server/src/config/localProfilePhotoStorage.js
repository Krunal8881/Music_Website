import { randomUUID } from "node:crypto";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  ARTIST_UPLOADS_DIR,
  ASSETS_DIR,
  UPLOADS_DIR,
} from "./localAudioStorage.js";

const extensionByMimeType = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export async function storeProfilePhoto(file, artistId) {
  const extension = extensionByMimeType[file.mimetype];
  if (!extension) {
    const error = new Error("Only JPG, PNG, and WebP profile photos can be stored.");
    error.status = 400;
    throw error;
  }
  if (!/^[a-f\d]{24}$/i.test(String(artistId))) {
    throw new Error("Cannot determine the artist folder for this profile photo.");
  }

  const filename = `${randomUUID()}.${extension}`;
  const directory = path.resolve(ARTIST_UPLOADS_DIR, String(artistId), "profile");
  await mkdir(directory, { recursive: true });
  await writeFile(path.join(directory, filename), file.buffer, { flag: "wx" });

  return {
    photoUrl: `/uploads/artists/${artistId}/profile/${filename}`,
  };
}

export async function deleteStoredProfilePhoto(photoUrl, artistId) {
  const match =
    typeof photoUrl === "string" &&
    photoUrl.match(
      /^\/(uploads|assets)\/artists\/([a-f\d]{24})\/profile\/([a-f\d-]{36}\.(?:jpg|png|webp))$/i,
    );
  if (!match || match[2].toLowerCase() !== String(artistId).toLowerCase()) {
    return false;
  }

  const source = match[1].toLowerCase();
  const filename = match[3];
  const relativePath = path.join(String(artistId), "profile", filename);
  const candidatePaths =
    source === "uploads"
      ? [path.resolve(ARTIST_UPLOADS_DIR, relativePath)]
      : [
          path.resolve(ARTIST_UPLOADS_DIR, relativePath),
          path.resolve(ASSETS_DIR, "artists", relativePath),
        ];

  for (const photoPath of candidatePaths) {
    const root = photoPath.startsWith(`${UPLOADS_DIR}${path.sep}`)
      ? UPLOADS_DIR
      : ASSETS_DIR;
    if (!photoPath.startsWith(`${root}${path.sep}`)) {
      throw new Error("Profile photo path is outside the configured storage directory.");
    }

    try {
      await unlink(photoPath);
      return true;
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
    }
  }

  return false;
}
