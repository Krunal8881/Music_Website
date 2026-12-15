import "dotenv/config";
import mongoose from "mongoose";
import connectDatabase from "./config/db.js";
import User from "./models/User.js";

async function promoteAdmin() {
  const email = process.argv[2]?.trim().toLowerCase();
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error("Provide the email of an existing account to promote.");
  }

  await connectDatabase();
  const user = await User.findOneAndUpdate(
    { email },
    { $set: { isAdmin: true } },
    { new: true, runValidators: true },
  );
  if (!user) {
    throw new Error(`No account found for ${email}. Register the account first.`);
  }

  console.log(`Administrator access granted to ${user.email}.`);
}

promoteAdmin()
  .catch((error) => {
    console.error("Could not promote administrator:", error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
