const configuredOrigins = process.env.CLIENT_URL || "http://localhost:5173";

export const CLIENT_ORIGINS = configuredOrigins
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);
