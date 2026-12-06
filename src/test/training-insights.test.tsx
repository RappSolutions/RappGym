import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { i18n } from "@/lib/i18n-core";
import { TrainingInsights } from "@/components/stats/TrainingInsights";

const { generate, viewState } = vi.hoisted(() => ({ generate: vi.fn(), viewState: { readOnly: false } }));

vi.mock("@/lib/training-insights.functions", () => ({ getTrainingInsights: vi.fn() }));
vi.mock("@/lib/ai-quota.functions", () => ({ getMyAiQuota: vi.fn() }));
vi.mock("@/lib/billing.functions", () => ({ getBillingStatus: vi.fn() }));
vi.mock("@/lib/user-view", () => ({ useUserView: () => viewState }));
vi.mock("@tanstack/react-start", () => ({ useServerFn: () => generate }));
vi.mock("@tanstack/react-query", async (importOriginal) => ({
  ...await importOriginal<typeof import("@tanstack/react-query")>(),
  useSuspenseQuery: () => ({ data: [] }),
  useQuery: () => ({ data: undefined }),
  useQueryClient: () => ({ invalidateQueries: () => Promise.resolve() }),
}));
vi.mock("@/hooks/use-gym", () => ({ useSelectedGym: () => [null] }));
vi.mock("@tanstack/react-router", async (importOriginal) => ({ ...(await importOriginal<object>()), useBlocker: () => ({ status: "idle" }) }));

afterEach(cleanup);
beforeEach(() => {
  viewState.readOnly = false;
  generate.mockReset();
  generate.mockResolvedValue({ insights: null, error: null });
});

describe("TrainingInsights initial request mode", () => {
  it("cannot issue paid AI requests while viewing another user", () => {
    viewState.readOnly = true;
    render(<TrainingInsights exercises={[]} hasLog initialMode="plan" />);
    fireEvent.click(screen.getByRole("button", { name: i18n.getFixedT("en")("trainingInsights.suggestWorkouts") }));
    expect(generate).not.toHaveBeenCalled();
  });
  it("submits a plan when opened from the workout AI shortcut", async () => {
    render(<TrainingInsights exercises={[]} hasLog initialMode="plan" />);
    fireEvent.click(screen.getByRole("button", { name: i18n.getFixedT("en")("trainingInsights.suggestWorkouts") }));
    await waitFor(() => expect(generate).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ request: expect.objectContaining({ mode: "plan", question: "" }) }),
    })));
  });

  it("defaults to planning without an initial mode", async () => {
    render(<TrainingInsights exercises={[]} hasLog />);
    fireEvent.click(screen.getByRole("button", { name: i18n.getFixedT("en")("trainingInsights.suggestWorkouts") }));
    await waitFor(() => expect(generate).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ request: expect.objectContaining({ mode: "plan" }) }),
    })));
  });

  it("allows switching to analysis after opening in planning mode", async () => {
    render(<TrainingInsights exercises={[]} hasLog initialMode="plan" />);
    fireEvent.click(screen.getByRole("button", { name: i18n.getFixedT("en")("trainingInsights.analysisQuestions") }));
    fireEvent.click(screen.getByRole("button", { name: i18n.getFixedT("en")("trainingInsights.analyzeMyWorkouts") }));
    await waitFor(() => expect(generate).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ request: expect.objectContaining({ mode: "summary" }) }),
    })));
  });
});