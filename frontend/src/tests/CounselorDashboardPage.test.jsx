import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import axios from "../api/axiosClient.js";
import CounselorDashboardPage from "../pages/CounselorDashboardPage.jsx";

vi.mock("../api/axiosClient.js", () => ({
  default: {
    get: vi.fn(),
  },
}));

vi.mock("../context/AuthContext.jsx", () => ({
  useAuth: () => ({
    user: { _id: "counselor-1", role: "counselor" },
  }),
}));

vi.mock("../components/ui/PageHeader", () => ({ default: () => null }));
vi.mock("../components/ui/StatTile", () => ({ default: () => null }));
vi.mock("../components/ui/Modal", () => ({ default: () => null }));
vi.mock("../components/ResourceForm", () => ({ default: () => null }));
vi.mock("../components/ui/Toast", () => ({
  useToast: () => [null, vi.fn()],
}));

const students = [
  {
    _id: "student-1",
    name: "Amira Patel",
    email: "amira@example.com",
    isActive: true,
    canViewMood: true,
    latestSharedMood: { mood: 4, date: "2026-12-09T10:00:00.000Z" },
  },
  {
    _id: "student-2",
    name: "Ben Singh",
    email: "ben@example.com",
    isActive: false,
    canViewMood: false,
    latestSharedMood: null,
  },
  {
    _id: "student-3",
    name: "Cleo Martin",
    email: "cleo@example.com",
    isActive: true,
    canViewMood: true,
    latestSharedMood: null,
  },
];

const openStudentsTab = async () => {
  render(<CounselorDashboardPage />);
  fireEvent.click(screen.getByRole("tab", { name: /Students/ }));
  await screen.findByText("Amira Patel");
};

describe("CounselorDashboardPage student filters", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    axios.get.mockImplementation((url) =>
      Promise.resolve({ data: url === "/students/counselor" ? students : [] })
    );
  });

  it("combines name, account, sharing, and latest mood filters", async () => {
    await openStudentsTab();

    fireEvent.change(screen.getByRole("searchbox", { name: "Search students" }), {
      target: { value: "amira" },
    });
    fireEvent.change(screen.getByLabelText("Account status"), {
      target: { value: "active" },
    });
    fireEvent.change(screen.getByLabelText("Mood sharing"), {
      target: { value: "sharing" },
    });
    fireEvent.change(screen.getByLabelText("Latest shared mood"), {
      target: { value: "4" },
    });

    expect(screen.getByText("Amira Patel")).toBeInTheDocument();
    expect(screen.queryByText("Ben Singh")).not.toBeInTheDocument();
    expect(screen.queryByText("Cleo Martin")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(screen.getByText("Ben Singh")).toBeInTheDocument();
    expect(screen.getByText("Cleo Martin")).toBeInTheDocument();
  });

  it("filters for shared students who have not shared a check-in", async () => {
    await openStudentsTab();

    fireEvent.change(screen.getByLabelText("Latest shared mood"), {
      target: { value: "none" },
    });

    expect(screen.getByText("Cleo Martin")).toBeInTheDocument();
    expect(screen.queryByText("Amira Patel")).not.toBeInTheDocument();
    expect(screen.queryByText("Ben Singh")).not.toBeInTheDocument();
  });
});
