// Logs how long each step of starting a stack takes, so any run (local, CI, `pnpm shoot`) shows
// where its setup time goes before a journey starts.

/** Logs a line about the stack's setup, on stderr: `pnpm shoot` prints only its shots on stdout. */
export function logSetup(message: string): void {
  process.stderr.write(`e2e setup: ${message}\n`);
}

/** Runs `step`, then logs its name and how long it took, whether it succeeded or failed. */
export async function timed<T>(name: string, step: () => Promise<T>): Promise<T> {
  const started = performance.now();
  try {
    return await step();
  } finally {
    const seconds = ((performance.now() - started) / 1000).toFixed(1);
    logSetup(`${name} ${seconds}s`);
  }
}
