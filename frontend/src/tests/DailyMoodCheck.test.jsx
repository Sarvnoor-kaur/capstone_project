import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import DailyMoodCheck from "../components/dashboard/DailyMoodCheck.jsx";

describe("DailyMoodCheck", () => {
  it("shows real mood statistics and saves a selected check-in", async () => {
    const onMoodSubmit = vi.fn().mockResolvedValue(undefined);
    render(
      <DailyMoodCheck
        onMoodSubmit={onMoodSubmit}
        weeklyStats={{
          weeklyAverage: 4.2,
          currentStreak: 3,
          totalEntries: 15,
        }}
      />
    );

    expect(screen.getByText("4.2/5")).toBeInTheDocument();
    expect(screen.getByText("3 days")).toBeInTheDocument();
    expect(screen.getByText("15")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Very Happy/i }));

    await waitFor(() => {
      expect(onMoodSubmit).toHaveBeenCalledWith(
        expect.objectContaining({ label: "Very Happy", value: 5 })
      );
    });
    expect(screen.getByText(/Thanks for checking in/i)).toBeInTheDocument();
  });

  it("reports a failed check-in instead of showing a false success", async () => {
    const onMoodSubmit = vi.fn().mockRejectedValue(new Error("network error"));
    render(<DailyMoodCheck onMoodSubmit={onMoodSubmit} />);

    fireEvent.click(screen.getByRole("button", { name: /Sad/i }));

    expect(
      await screen.findByRole("alert")
    ).toHaveTextContent("Your mood could not be saved.");
  });

  it("does not allow another check-in when today's mood is already recorded", () => {
    const onMoodSubmit = vi.fn();
    render(
      <DailyMoodCheck
        onMoodSubmit={onMoodSubmit}
        weeklyStats={{ todayMood: 4 }}
      />
    );

    expect(screen.getByRole("status")).toHaveTextContent(
      "You've already checked in today."
    );
    expect(screen.queryByRole("button", { name: /Very Happy/i })).toBeNull();
    expect(onMoodSubmit).not.toHaveBeenCalled();
  });
});
