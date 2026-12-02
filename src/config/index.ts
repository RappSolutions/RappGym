import raw from "./app-config.json";

export interface AppConfig {
  workout: { stopwatch: { /** Seconds added before flooring stopwatch time to whole minutes. */ minuteGraceSeconds: number } };
}

export const appConfig: AppConfig = raw;
