import "dotenv/config";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import connectDatabase from "./config/db.js";
import User from "./models/User.js";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const BCRYPT_MAX_PASSWORD_BYTES = 72;

async function createAdmin() {
  const name = process.env.ADMIN_NAME?.trim() || "Sound Stage Admin";
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase() || "";
  const password = process.env.ADMIN_PASSWORD;

  if (name.length < 2 || name.length > 80) {
    throw new Error("ADMIN_NAME must be between 2 and 80 characters.");
  }
  if (!EMAIL_PATTERN.test(email) || email.length > 254) {
    throw new Error("Set a valid ADMIN_EMAIL before creating the administrator.");
  }
  if (
    typeof password !== "string" ||
    password.length < 8 ||
    Buffer.byteLength(password, "utf8") > BCRYPT_MAX_PASSWORD_BYTES
  ) {
    throw new Error("ADMIN_PASSWORD must be at least 8 characters and no more than 72 bytes.");
  }

  await connectDatabase();

  const existingUser = await User.findOne({ email }).select("+password isAdmin");
  const passwordHash = await bcrypt.hash(password, 12);

  if (existingUser) {
    if (!existingUser.isAdmin) {
      throw new Error(
        `An account already exists for ${email}. Verify ownership, then use npm run admin:promote -- ${email}.`,
      );
    }

    existingUser.password = passwordHash;
    await existingUser.save();
    console.log(`Administrator credentials updated for ${email}.`);
    return;
  }

  await User.create({
    name,
    email,
    password: passwordHash,
    isAdmin: true,
    role: "other",
  });

  console.log(`Administrator account created for ${email}.`);
}

createAdmin()
  .catch((error) => {
    console.error("Could not create administrator:", error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
