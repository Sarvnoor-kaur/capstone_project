import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import axios from "../api/axiosClient.js";
import SupportPage from "../pages/SupportPage.jsx";

vi.mock("../api/axiosClient.js", () => ({
  default: {
    get: vi.fn(),
  },
}));

vi.mock("../context/AuthContext.jsx", () => ({
  useAuth: () => ({
    user: { _id: "student-1", role: "student" },
  }),
}));

vi.mock("../components/ui/PageHeader", () => ({ default: () => null }));
vi.mock("../components/SupportRequestForm", () => ({ default: () => null }));

const request = (status) => ({
  _id: "request-1",
  topic: "Counseling session",
  description: "I would like to talk.",
  status,
  preferredMode: "call",
  appointmentSlot: "2026-12-15T10:00:00.000Z",
  createdAt: "2026-12-01T10:00:00.000Z",
  meetLink: "https://meet.google.com/abc-defg-hij",
});

describe("SupportPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("hides the Google Meet link for a closed request", async () => {
    axios.get.mockResolvedValueOnce({ data: [request("closed")] });

    render(<SupportPage />);

    await screen.findByText("Counseling session");
    expect(screen.queryByRole("link", { name: /Join Google Meet/i })).not.toBeInTheDocument();
  });

  it("shows the Google Meet link for an active request", async () => {
    axios.get.mockResolvedValueOnce({ data: [request("in_progress")] });

    render(<SupportPage />);

    expect(await screen.findByRole("link", { name: /Join Google Meet/i })).toBeInTheDocument();
  });
});
