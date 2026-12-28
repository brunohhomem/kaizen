/** Runs a write that must not stop the 192 screen: an uncaught error closes the app in release builds. */
export function attempt(write: () => void): void {
  try {
    write();
  } catch (error) {
    console.warn("safety", error);
  }
}
