// Brand palette. Plain literals so values stay easy to change and review.
const brandColors = {
  background: "#0063FF", // Primary brand background blue.
  around: "#0042AD", // Dark blue brand surround and borders.
  highlight: "#FFFF00", // High-contrast yellow accent.
  white: "#FFFFFF", // Plain white.
};

// Central app tunables. Plain literals so values stay easy to change and review.
export const appConfig = {
  language: { default: "en" }, // Default language when no explicit language is supplied or saved.
  /** Home page playlist link; name and URL only, nothing fetched from Spotify. */
  spotifyPlaylist: { name: "RappGym", url: "https://open.spotify.com/playlist/10rf2lR4V9T9HX87sKuaxB" },
  brand: { colors: brandColors }, // Brand palette shared by app chrome and derived defaults.
  workout: {
    stopwatch: {
      minuteGraceSeconds: 5, // Seconds added before flooring stopwatch time to whole minutes.
    },
    loadStepKg: 5, // Kilograms added or removed by the load +/- buttons in the runner.
    repStep: 1, // Reps added or removed by the reps +/- buttons in the runner.
    builderDefaultLaps: 3, // Default laps (and sets per exercise) when creating a workout.
    builderDefaultReps: 12, // Default reps per set when creating a workout.
    spontaneousDefaultReps: 10, // Default reps for a new spontaneous exercise without history.
    spontaneousDefaultTimed: 1, // Default seconds/minutes for a new timed spontaneous exercise without history.
    stationDefaultSets: 3, // Default sets for a new exercise in non-circuit mode.
  },
  stats: {
    dashboard: {
      recentWindowDays: 30, // Window for Home volume and active-exercise KPIs.
      averageWindowWeeks: 4, // Weeks averaged for the workouts-per-week KPI.
    },
    exportDefaultPeriod: "all", // Preselected period in the statistics export dialog.
    tonnageTonneThresholdKg: 1000, // Kilograms from which tonnage is shown in tonnes.
    categoryFallbackColor: brandColors.background.toLowerCase(), // Category colour used when none is set or recognised; lowercase for the HTML colour input and hex check.
  },
  ai: {
    catalogueSeed: { text: { model: "openai/gpt-6-astra", inputUsdPerMtoken: 1.25, outputUsdPerMtoken: 10 }, image: { model: "openai/gpt-image-2.5-sunburst", usdPerImage: 0.15 } }, // Initial catalogue defaults only; runtime models/prices come from DB. Image price is an estimate, not an invoice.
    planDefaults: { workoutCount: 1, periodDays: 1, sessionMinutes: 45 }, // Plan form prefill when no earlier plan request exists; counts are also the AI fallback.
    sessionMinutesOptions: [15, 30, 45, 60, 75, 90, 120], // Selectable plan session lengths; unmatched history values stay unselected.
    defaultUsage: { summary: { input: 4000, output: 1500 }, plan: { input: 4500, output: 3500 } }, // Token estimate per request mode before any history exists.
    supporterMonthlyQuota: 30, // AI requests per month included for supporters.
    sekPerUsd: 10.5, // Exchange rate used to show AI cost in SEK.
    usageHistoryMonths: 6, // Months shown in the admin AI usage overview.
  },
  ui: {
    pdf: { pageWidthMm: 210, pageHeightMm: 297, marginMm: 12, boxHeightWithImageMm: 38, boxHeightMm: 24, maxImageWidthMm: 50, imageMaxPx: 400 }, // Workout PDF page, box and image dimensions.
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
