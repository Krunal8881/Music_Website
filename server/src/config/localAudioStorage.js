import { randomUUID } from "node:crypto";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { deleteAudio as deleteCloudinaryAudio } from "./cloudinary.js";

const configDirectory = path.dirname(fileURLToPath(import.meta.url));
export const ASSETS_DIR = path.resolve(configDirectory, "../../assets");
export const UPLOADS_DIR = path.resolve(configDirectory, "../../uploads");
export const ARTIST_UPLOADS_DIR = path.resolve(UPLOADS_DIR, "artists");

export async function storeAudio(file, artistId) {
  const extension = file.originalname.split(".").pop()?.toLowerCase();
  if (!["mp3", "wav"].includes(extension)) {
    const error = new Error("Only MP3 and WAV audio files can be stored.");
    error.status = 400;
    throw error;
  }
  if (!/^[a-f\d]{24}$/i.test(String(artistId))) {
    throw new Error("Cannot determine the artist folder for this upload.");
  }

  const filename = `${randomUUID()}.${extension}`;
  const directory = path.resolve(ARTIST_UPLOADS_DIR, String(artistId), "songs");
  await mkdir(directory, { recursive: true });
  await writeFile(path.join(directory, filename), file.buffer, { flag: "wx" });

  const audioStorageKey = `artists/${artistId}/songs/${filename}`;
  return {
    audioStorageKey,
    audioUrl: `/uploads/${audioStorageKey}`,
  };
}

export async function deleteStoredAudio(audioStorageKey) {
  if (
    typeof audioStorageKey !== "string" ||
    !/^artists\/[a-f\d]{24}\/songs\/[a-f\d-]{36}\.(mp3|wav)$/i.test(audioStorageKey)
  ) {
    throw new Error("Invalid local audio storage key.");
  }

  const relativePath = audioStorageKey.split("/");
  const uploadPath = path.resolve(UPLOADS_DIR, ...relativePath);
  const uploadsPrefix = `${UPLOADS_DIR}${path.sep}`;
  if (!uploadPath.startsWith(uploadsPrefix)) {
    throw new Error("Audio file path is outside the uploads directory.");
  }

  try {
    await unlink(uploadPath);
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
    const legacyPath = path.resolve(ASSETS_DIR, ...relativePath);
    const assetsPrefix = `${ASSETS_DIR}${path.sep}`;
    if (!legacyPath.startsWith(assetsPrefix)) {
      throw new Error("Audio file path is outside the assets directory.");
    }
    try {
      await unlink(legacyPath);
    } catch (legacyError) {
      if (legacyError.code !== "ENOENT") throw legacyError;
    }
  }
}

export async function deleteDemoAudio(demo) {
  if (demo.audioStorageKey) {
    await deleteStoredAudio(demo.audioStorageKey);
  } else if (demo.audioPublicId) {
    await deleteCloudinaryAudio(demo.audioPublicId);
  }
}
