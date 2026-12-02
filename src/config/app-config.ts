// Central app tunables. Plain literals so values stay easy to change and review.
export const appConfig = {
  workout: {
    stopwatch: {
      minuteGraceSeconds: 5, // Seconds added before flooring stopwatch time to whole minutes.
    },
  },
  stats: {
    dashboard: {
      recentWindowDays: 30, // Window for Home volume and active-exercise KPIs.
      averageWindowWeeks: 4, // Weeks averaged for the workouts-per-week KPI.
    },
  },
  ai: {
    supporterMonthlyQuota: 30, // AI requests per month included for supporters.
    sekPerUsd: 10.5, // Exchange rate used to show AI cost in SEK.
    usageHistoryMonths: 6, // Months shown in the admin AI usage overview.
  },
  ui: {
    avatarOutputPx: 256, // Square pixel size of saved profile pictures.
    splashHandoffMs: 180, // Delay before the startup splash hides between loading phases.
    pdfImageUrlTtlSeconds: 600, // Lifetime of signed image links embedded in workout PDF exports.
  },
  system: {
    exerciseImageUrlTtlSeconds: 3600, // Lifetime of signed exercise image links in the app.
    publicImageUrlTtlSeconds: 300, // Lifetime of signed image links on the public catalogue.
  },
};

export type AppConfig = typeof appConfig;
