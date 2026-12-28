// Bundles the app the way Gradle does in the cloud build.
// pnpm's bin shims set NODE_PATH, which hides undeclared dependencies, so it is removed here.
import { spawnSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";

const require = createRequire(import.meta.url);
const root = join(import.meta.dirname, "..");
const out = join(root, "dist", "check-bundle");
mkdirSync(out, { recursive: true });

const env = { ...process.env, NODE_ENV: "production", CI: "1" };
delete env.NODE_PATH;

const { status } = spawnSync(
  process.execPath,
  [
    require.resolve("expo/bin/cli"),
    "export:embed",
    "--platform", "android",
    "--dev", "false",
    "--reset-cache",
    "--entry-file", require.resolve("expo-router/entry"),
    "--bundle-output", join(out, "index.android.bundle"),
    "--assets-dest", join(out, "res"),
  ],
  { cwd: root, env, stdio: "inherit" },
);
process.exit(status ?? 1);
