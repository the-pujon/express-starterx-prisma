import { Server } from "http";
import app from "./app";
import config from "./core/config";
import prisma from "./core/database/prisma";

let server: Server;
const port = Number(config.port) || 5000;

async function main() {
  try {
    if (!config.jwt_access_secret) {
      throw new Error("❌ JWT_ACCESS_SECRET is not set. Check your .env or PM2 env settings.");
    }

    await prisma.$connect();
    console.log("✅ PostgreSQL database connected successfully");

    server = app.listen(port, "0.0.0.0", () => {
      console.log(`🚀 App is listening on port ${port}`);
    });
  } catch (err) {
    console.error("❌ Startup Error:", err);
    process.exit(1);
  }
}
main();

process.on("unhandledRejection", (err) => {
  console.log("❌ UnhandledRejection detected, shutting down...", err);
  if (server) {
    server.close(() => process.exit(1));
  }
});

process.on("uncaughtException", () => {
  console.log("❌ UncaughtException detected, shutting down...");
  process.exit(1);
});

process.on("SIGTERM", async () => {
  console.log("SIGTERM received, closing server...");
  if (server) server.close();
  await prisma.$disconnect();
  process.exit(0);
});
