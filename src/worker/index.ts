import { startWorker } from "./worker";

const worker = startWorker();

// Повторний сигнал (наприклад, від Ctrl+C і npm одночасно) безпечний.
for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.on(signal, () => worker.stop());
}

await worker.done;
