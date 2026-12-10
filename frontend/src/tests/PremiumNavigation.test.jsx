import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import PremiumSidebar from "../components/layout/PremiumSidebar.jsx";
import PremiumTopbar from "../components/layout/PremiumTopbar.jsx";

vi.mock("../context/AuthContext.jsx", () => ({
  useAuth: () => ({
    user: { name: "Test Student", role: "student" },
    logout: () => {},
  }),
}));

vi.mock("../components/ui/ThemeToggle.jsx", () => ({
  default: () => null,
}));

const renderWithRouter = (component) =>
  render(<MemoryRouter>{component}</MemoryRouter>);

describe("premium navigation", () => {
  it("does not render a global resource search in the top bar", () => {
    renderWithRouter(<PremiumTopbar toggleSidebar={() => {}} />);

    expect(
      screen.queryByRole("searchbox", { name: "Search resources" })
    ).not.toBeInTheDocument();
  });

  it("omits FAQ from the counselor sidebar", () => {
    renderWithRouter(
      <PremiumSidebar
        isOpen
        isMobile={false}
        toggleSidebar={() => {}}
        userRole="counselor"
      />
    );

    expect(screen.queryByRole("link", { name: "FAQ" })).not.toBeInTheDocument();
  });

  it("keeps FAQ in the student sidebar", () => {
    renderWithRouter(
      <PremiumSidebar
        isOpen
        isMobile={false}
        toggleSidebar={() => {}}
        userRole="student"
      />
    );

    expect(screen.getByRole("link", { name: "FAQ" })).toBeInTheDocument();
  });
});
