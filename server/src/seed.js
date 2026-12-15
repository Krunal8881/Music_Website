import "dotenv/config";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import connectDatabase from "./config/db.js";
import Comment from "./models/Comment.js";
import Conversation from "./models/Conversation.js";
import Demo from "./models/Demo.js";
import Invite from "./models/Invite.js";
import Message from "./models/Message.js";
import Project from "./models/Project.js";
import User from "./models/User.js";

const samplePassword = "SoundStage123!";

const userSamples = [
  {
    key: "maya",
    name: "Maya Chen",
    email: "maya@example.com",
    role: "singer",
    skills: ["lead vocals", "harmony", "lyrics"],
    genres: ["indie pop", "soul"],
    location: "Portland, OR",
    bio: "Vocalist and songwriter looking for thoughtful collaborators and late-night melodies.",
  },
  {
    key: "jordan",
    name: "Jordan Blake",
    email: "jordan@example.com",
    role: "producer",
    skills: ["production", "mixing", "synth"],
    genres: ["indie pop", "electronic"],
    location: "Seattle, WA",
    bio: "Producer building warm, textured arrangements for independent artists.",
  },
  {
    key: "alex",
    name: "Alex Rivera",
    email: "alex@example.com",
    role: "guitarist",
    skills: ["electric guitar", "acoustic guitar", "arrangement"],
    genres: ["indie rock", "folk"],
    location: "Austin, TX",
    bio: "Guitarist drawn to bright hooks, roomy tones, and collaborative recording sessions.",
  },
  {
    key: "sam",
    name: "Sam Okafor",
    email: "sam@example.com",
    role: "drummer",
    skills: ["drums", "percussion", "live recording"],
    genres: ["indie rock", "soul"],
    location: "Chicago, IL",
    bio: "Session drummer bringing a human groove to home-studio and live-room projects.",
  },
];

async function seed() {
  await connectDatabase();
  const passwordHash = await bcrypt.hash(samplePassword, 12);
  const users = {};

  for (const sample of userSamples) {
    const user = await User.findOneAndUpdate(
      { email: sample.email },
      {
        $set: {
          name: sample.name,
          password: passwordHash,
          role: sample.role,
          skills: sample.skills,
          genres: sample.genres,
          location: sample.location,
          bio: sample.bio,
        },
      },
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true },
    );
    users[sample.key] = user;
  }

  const demoSamples = [
    {
      key: "paper-moons",
      owner: "maya",
      title: "Paper Moons",
      description: "A soft vocal sketch looking for a patient piano and a little room to breathe.",
      audioUrl: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3",
      audioFormat: "mp3",
      genres: ["indie pop", "soul"],
    },
    {
      key: "blue-hour",
      owner: "jordan",
      title: "Blue Hour (production idea)",
      description: "A hazy synth-and-drum bed with space for a lead vocal and live bass.",
      audioUrl: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3",
      audioFormat: "mp3",
      genres: ["indie pop", "electronic"],
    },
    {
      key: "porchlight",
      owner: "alex",
      title: "Porchlight",
      description: "An open-tuned guitar idea that could grow into a warm indie-rock arrangement.",
      audioUrl: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3",
      audioFormat: "mp3",
      genres: ["indie rock", "folk"],
    },
    {
      key: "slow-bloom",
      owner: "sam",
      title: "Slow Bloom",
      description: "A relaxed drum groove recorded as a starting point for a soul-leaning track.",
      audioUrl: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3",
      audioFormat: "mp3",
      genres: ["soul", "indie rock"],
    },
  ];

  const demos = {};
  for (const sample of demoSamples) {
    const demo = await Demo.findOneAndUpdate(
      { owner: users[sample.owner]._id, title: sample.title },
      {
        $set: {
          description: sample.description,
          audioUrl: sample.audioUrl,
          audioStorageKey: "",
          audioPublicId: "",
          audioFormat: sample.audioFormat,
          genres: sample.genres,
        },
      },
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true },
    );
    demos[sample.key] = demo;
  }

  const commentSamples = [
    { demo: "paper-moons", author: "jordan", body: "The vocal phrasing is lovely. I can hear a warm Rhodes part under this." },
    { demo: "blue-hour", author: "maya", body: "This has a great late-night feel. I would love to try a melody over it." },
    { demo: "porchlight", author: "sam", body: "That guitar tone is inviting. A brushed groove could fit this really well." },
    { demo: "slow-bloom", author: "alex", body: "Nice pocket. I have a guitar texture in mind that would sit around this." },
  ];

  for (const sample of commentSamples) {
    await Comment.updateOne(
      {
        demo: demos[sample.demo]._id,
        author: users[sample.author]._id,
        body: sample.body,
      },
      { $setOnInsert: { demo: demos[sample.demo]._id, author: users[sample.author]._id, body: sample.body } },
      { upsert: true, setDefaultsOnInsert: true },
    );
  }

  const projectSamples = [
    {
      key: "midnight-signals",
      creator: "jordan",
      title: "Midnight Signals",
      description: "Looking for a vocalist and drummer to turn a collection of late-night production sketches into a finished indie-pop single.",
      type: "production",
      genres: ["indie pop", "electronic"],
      rolesNeeded: ["singer", "drummer"],
    },
    {
      key: "porch-sessions",
      creator: "alex",
      title: "Porch Sessions",
      description: "A remote recording project for stripped-back folk songs, with space for vocals and percussion.",
      type: "recording",
      genres: ["folk", "indie rock"],
      rolesNeeded: ["singer", "percussionist"],
    },
    {
      key: "slow-bloom-live",
      creator: "sam",
      title: "Slow Bloom Live Room",
      description: "Building a live-room soul demo with keys, guitar, and a relaxed rhythm section.",
      type: "recording",
      genres: ["soul"],
      rolesNeeded: ["keyboardist", "guitarist"],
    },
  ];

  const projects = {};
  for (const sample of projectSamples) {
    const creator = users[sample.creator];
    const project = await Project.findOneAndUpdate(
      { creator: creator._id, title: sample.title },
      {
        $set: {
          description: sample.description,
          type: sample.type,
          status: "recruiting",
          genres: sample.genres,
          rolesNeeded: sample.rolesNeeded,
          members: [{ user: creator._id, role: creator.role }],
        },
      },
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true },
    );
    projects[sample.key] = project;
  }

  await Invite.findOneAndUpdate(
    {
      project: projects["midnight-signals"]._id,
      sender: users.jordan._id,
      recipient: users.maya._id,
      message: "Your vocal demo has the kind of warmth this project needs. Would you like to collaborate?",
    },
    {
      $setOnInsert: {
        project: projects["midnight-signals"]._id,
        sender: users.jordan._id,
        recipient: users.maya._id,
        message: "Your vocal demo has the kind of warmth this project needs. Would you like to collaborate?",
        status: "pending",
      },
    },
    { upsert: true, setDefaultsOnInsert: true },
  );

  const participants = [users.maya._id, users.jordan._id].sort((a, b) =>
    a.toString().localeCompare(b.toString()),
  );
  const pairKey = participants.map(String).sort().join(":");
  const conversation = await Conversation.findOneAndUpdate(
    { pairKey },
    { $setOnInsert: { participants, pairKey, lastMessageAt: new Date() } },
    { new: true, upsert: true, setDefaultsOnInsert: true },
  );

  const messageSamples = [
    { sender: "jordan", recipient: "maya", body: "Hey Maya, I heard your Paper Moons demo. The melody is beautiful." },
    { sender: "maya", recipient: "jordan", body: "Thank you! I would love to hear what you have in mind for the arrangement." },
    { sender: "jordan", recipient: "maya", body: "I sent you an invite to Midnight Signals. No pressure—take a listen when you have a moment." },
  ];

  for (const sample of messageSamples) {
    await Message.updateOne(
      {
        conversation: conversation._id,
        sender: users[sample.sender]._id,
        body: sample.body,
      },
      {
        $setOnInsert: {
          conversation: conversation._id,
          sender: users[sample.sender]._id,
          recipient: users[sample.recipient]._id,
          body: sample.body,
        },
      },
      { upsert: true, setDefaultsOnInsert: true },
    );
  }

  const latestMessage = await Message.findOne({ conversation: conversation._id })
    .sort({ createdAt: -1 })
    .select("createdAt");
  if (latestMessage) {
    await Conversation.updateOne(
      { _id: conversation._id },
      { $set: { lastMessageAt: latestMessage.createdAt } },
    );
  }

  console.log("Sample data is ready.");
  console.log(`Login email: ${users.maya.email}`);
  console.log(`Password: ${samplePassword}`);
}

seed()
  .catch((error) => {
    console.error("Could not seed sample data:", error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
