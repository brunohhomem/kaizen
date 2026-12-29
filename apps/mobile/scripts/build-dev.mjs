// Compiles "Kaizen Dev" on this computer, without the Expo cloud, and prints the APK path.
import { execSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const env = { ...process.env, APP_VARIANT: "development", CI: "1", NODE_ENV: "development" };
const run = (command, cwd) => execSync(command, { cwd, env, stdio: "inherit" });

run("npx expo prebuild --platform android --clean --no-install", root);
const windows = process.platform === "win32";
// The default CMake brings a ninja that fails on long Windows paths.
const cmake = windows ? "-Pandroid.cmakeVersion=3.31.6" : "";
// arm64 only, like eas.json; few workers so the computer stays usable.
// No daemon: on Windows it keeps files locked and breaks the next build.
run(
  `${windows ? ".\\gradlew.bat" : "./gradlew"} app:assembleDebug -PreactNativeArchitectures=arm64-v8a --max-workers=4 --no-daemon --console=plain ${cmake}`,
  `${root}/android`,
);
console.log("\nAPK: apps/mobile/android/app/build/outputs/apk/debug/app-debug.apk");
