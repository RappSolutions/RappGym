// Central app tunables. Plain literals so values stay easy to change and review.
export const appConfig = {
  workout: {
    stopwatch: {
      minuteGraceSeconds: 5, // Seconds added before flooring stopwatch time to whole minutes.
    },
  },
};

export type AppConfig = typeof appConfig;
