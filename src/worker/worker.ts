export interface Worker {
  /** Завершується, коли обробник зупинено. */
  readonly done: Promise<void>;
  stop(): void;
}

// Поки що обробник лише тримає процес живим: розсилку ще не реалізовано.
export function startWorker(log: (message: string) => void = console.log): Worker {
  const heartbeat = setInterval(() => {}, 60_000);
  const { promise: done, resolve } = Promise.withResolvers<void>();
  let stopped = false;

  log("Обробник нагадувань запущено (розсилку ще не реалізовано)");

  return {
    done,
    stop() {
      if (stopped) return;
      stopped = true;
      clearInterval(heartbeat);
      log("Обробник нагадувань зупинено");
      resolve();
    },
  };
}
