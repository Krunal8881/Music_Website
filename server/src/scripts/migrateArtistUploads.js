import { constants } from "node:fs";
import { copyFile, mkdir, readdir, stat, unlink } from "node:fs/promises";
import path from "node:path";
import { ARTIST_UPLOADS_DIR, ASSETS_DIR } from "../config/localAudioStorage.js";

const sourceDirectory = path.resolve(ASSETS_DIR, "artists");
const entriesToMove = [];

async function collectFiles(directory) {
  let entries;
  try {
    entries = await readdir(directory, { withFileTypes: true });
  } catch (error) {
    if (error.code === "ENOENT" && directory === sourceDirectory) return;
    throw error;
  }

  for (const entry of entries) {
    const sourcePath = path.join(directory, entry.name);
    if (entry.isSymbolicLink()) {
      throw new Error(`Refusing to migrate symbolic link: ${sourcePath}`);
    }
    if (entry.isDirectory()) {
      await collectFiles(sourcePath);
    } else if (entry.isFile()) {
      const relativePath = path.relative(sourceDirectory, sourcePath);
      const destinationPath = path.resolve(ARTIST_UPLOADS_DIR, relativePath);
      if (!destinationPath.startsWith(`${ARTIST_UPLOADS_DIR}${path.sep}`)) {
        throw new Error(`Artist upload path is outside the uploads directory: ${sourcePath}`);
      }

      try {
        await stat(destinationPath);
        throw new Error(`Migration stopped to avoid overwriting: ${destinationPath}`);
      } catch (error) {
        if (error.code !== "ENOENT") throw error;
      }
      entriesToMove.push({ sourcePath, destinationPath });
    } else {
      throw new Error(`Unsupported file type in artist uploads: ${sourcePath}`);
    }
  }
}

async function migrateArtistUploads() {
  await collectFiles(sourceDirectory);
  if (entriesToMove.length === 0) {
    console.log("No existing artist uploads found to migrate.");
    return;
  }

  for (const { sourcePath, destinationPath } of entriesToMove) {
    await mkdir(path.dirname(destinationPath), { recursive: true });
    await copyFile(sourcePath, destinationPath, constants.COPYFILE_EXCL);
    await unlink(sourcePath);
  }

  console.log(`Moved ${entriesToMove.length} artist upload(s) into ${ARTIST_UPLOADS_DIR}.`);
}

migrateArtistUploads().catch((error) => {
  console.error("Could not migrate artist uploads:", error.message);
  process.exitCode = 1;
});
