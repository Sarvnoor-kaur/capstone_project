import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import DailyMoodCheck from "../components/dashboard/DailyMoodCheck.jsx";

// The component links to the profile page, so it needs a router around it.
const renderWithRouter = (ui) => render(<MemoryRouter>{ui}</MemoryRouter>);

describe("DailyMoodCheck", () => {
  it("shows real mood statistics and saves a selected check-in", async () => {
    const onMoodSubmit = vi.fn().mockResolvedValue(undefined);
    renderWithRouter(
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
    renderWithRouter(<DailyMoodCheck onMoodSubmit={onMoodSubmit} />);

    // Exact name: /Sad/i would also match the "Very Sad" button.
    fireEvent.click(screen.getByRole("button", { name: "Sad" }));

    expect(
      await screen.findByRole("alert")
    ).toHaveTextContent("Your mood could not be saved.");
  });
});
