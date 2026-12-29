// Runs the API and the frontend together. Ctrl+C stops both.
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));

const run = (args, cwd) => spawn(process.execPath, args, { cwd, stdio: "inherit" });

const children = [
  run(["dev-local.js"], path.join(root, "Backend")),
  run([path.join("node_modules", "vite", "bin", "vite.js"), "--strictPort"], root),
];

// One without the other is not useful, so they stop together.
children.forEach((child) =>
  child.on("exit", (code) => {
    children.forEach((other) => other.kill());
    process.exitCode ||= code ?? 0;
  })
);
// Ctrl+C reaches the children too; wait for them to finish.
process.on("SIGINT", () => {});
