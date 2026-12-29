// Starts the API without any setup: whatever .env does not provide gets a local
// default. For development only; "npm start" still requires real settings.
require("dotenv").config({ quiet: true });

const fs = require("fs");
const path = require("path");
const { randomBytes } = require("crypto");

const DATA_DIR = path.join(__dirname, ".data");
const DB_DIR = path.join(DATA_DIR, "db");
const SECRET_FILE = path.join(DATA_DIR, "jwt-secret");

const BROWSERS = [
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
];

// Kept on disk so that logins survive a restart.
const localSecret = () => {
  if (!fs.existsSync(SECRET_FILE)) {
    fs.writeFileSync(SECRET_FILE, randomBytes(48).toString("hex"), { mode: 0o600 });
  }
  return fs.readFileSync(SECRET_FILE, "utf8");
};

const start = async () => {
  fs.mkdirSync(DB_DIR, { recursive: true });

  if (!process.env.JWT_SECRET) process.env.JWT_SECRET = localSecret();
  if (!process.env.PUPPETEER_EXECUTABLE_PATH) {
    const browser = BROWSERS.find((file) => fs.existsSync(file));
    if (browser) process.env.PUPPETEER_EXECUTABLE_PATH = browser;
  }

  if (!process.env.MONGO_URI) {
    console.log("No MONGO_URI set: starting a local database (downloaded the first time)");
    const { MongoMemoryServer } = require("mongodb-memory-server-core");
    const mongo = await MongoMemoryServer.create({
      instance: { dbName: "lazylancer", dbPath: DB_DIR, storageEngine: "wiredTiger" },
    });
    process.env.MONGO_URI = mongo.getUri("lazylancer");

    const stop = async () => {
      await mongo.stop({ doCleanup: false });
      process.exit(0);
    };
    process.once("SIGINT", stop);
    process.once("SIGTERM", stop);
  }

  require("./server");
};

start().catch((error) => {
  console.error("Could not start the local API:", error.message);
  process.exit(1);
});
