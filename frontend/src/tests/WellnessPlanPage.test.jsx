import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import WellnessPlanPage from "../pages/WellnessPlanPage.jsx";
import {
  createPlanActivity,
  getWellnessPlan,
} from "../services/wellnessPlanService.js";

vi.mock("../services/wellnessPlanService.js", () => ({
  completePlanActivity: vi.fn(),
  createPlanActivity: vi.fn(),
  deletePlanActivity: vi.fn(),
  getWellnessPlan: vi.fn(),
  reschedulePlanActivity: vi.fn(),
  skipPlanActivity: vi.fn(),
  updatePlanActivity: vi.fn(),
}));

const emptyPlan = {
  plan: { id: null, activities: [] },
  week: {
    start: "2026-12-06",
    end: "2026-12-12",
    activities: [],
    summary: { completed: 0, pending: 0, skipped: 0, total: 0, completionRate: 0 },
  },
  pendingAssessments: [],
};

const renderPage = () =>
  render(
    <MemoryRouter initialEntries={["/wellness-plan"]}>
      <WellnessPlanPage />
    </MemoryRouter>
  );

describe("Personal Wellness Plan", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getWellnessPlan.mockResolvedValue(emptyPlan);
    createPlanActivity.mockResolvedValue({ id: "activity-1" });
  });

  it("creates a scheduled mood check-in through the plan API", async () => {
    renderPage();
    await screen.findByText("No activities planned for this week");

    fireEvent.click(screen.getByRole("button", { name: "Add activity" }));
    fireEvent.change(screen.getByLabelText("Activity or goal"), {
      target: { value: "Morning check-in" },
    });
    fireEvent.change(screen.getByLabelText("Day"), {
      target: { value: "1" },
    });
    fireEvent.change(screen.getByLabelText("Preferred time (optional)"), {
      target: { value: "09:30" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Add to plan" }));

    await waitFor(() => {
      expect(createPlanActivity).toHaveBeenCalledWith({
        title: "Morning check-in",
        type: "mood",
        dayOfWeek: 1,
        preferredTime: "09:30",
      });
    });
    expect(await screen.findByText("Activity added to your weekly plan.")).toBeInTheDocument();
  });

  it("explains that skipped items do not count against progress", async () => {
    getWellnessPlan.mockResolvedValue({
      ...emptyPlan,
      plan: { id: "plan-1", activities: [] },
      week: {
        ...emptyPlan.week,
        activities: [
          {
            id: "activity-1",
            title: "Journal",
            type: "journal",
            dayOfWeek: 1,
            scheduledDate: "2026-12-07",
            date: "2026-12-07",
            status: "skipped",
            preferredTime: "",
          },
        ],
        summary: { completed: 0, pending: 0, skipped: 1, total: 0, completionRate: 0 },
      },
    });
    renderPage();

    expect(await screen.findByText(/1 skipped without affecting your progress/i)).toBeInTheDocument();
    expect(screen.getByText("Skipped")).toBeInTheDocument();
  });
});
