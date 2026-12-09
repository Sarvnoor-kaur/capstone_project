import { render, screen, fireEvent } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import { ThemeProvider } from "../context/ThemeContext.jsx";
import FaqPage from "../pages/FaqPage.jsx";

vi.mock("../context/AuthContext.jsx", () => ({
  useAuth: () => ({ user: null, loading: false }),
}));

const renderFaqPage = (props = {}) =>
  render(
    <ThemeProvider>
      <MemoryRouter>
        <FaqPage {...props} />
      </MemoryRouter>
    </ThemeProvider>
  );

describe("FaqPage", () => {
  it("renders the page title, introduction, and all four sections", () => {
    renderFaqPage();

    expect(
      screen.getByRole("heading", { level: 1, name: "Frequently Asked Questions" })
    ).toBeInTheDocument();

    expect(
      screen.getByText(
        "Find answers about Mentovya, AI support, privacy, assessments, and connecting with a counselor."
      )
    ).toBeInTheDocument();

    expect(screen.getByRole("heading", { level: 2, name: "About Mentovya" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "AI and privacy" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "Assessments" })).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 2, name: "Counseling and urgent support" })
    ).toBeInTheDocument();
  });

  it("uses accessible accordion controls that toggle and support keyboard navigation", () => {
    renderFaqPage();

    const firstButton = screen.getByRole("button", { name: "What is Mentovya?" });
    const secondButton = screen.getByRole("button", {
      name: "Is Mentovya a therapist or doctor?",
    });

    expect(firstButton).toHaveAttribute("aria-expanded", "false");
    const panelId = firstButton.getAttribute("aria-controls");
    const panel = document.getElementById(panelId);
    expect(panel).toHaveAttribute("role", "region");
    expect(panel).toHaveAttribute("hidden");

    fireEvent.click(firstButton);
    expect(firstButton).toHaveAttribute("aria-expanded", "true");
    expect(panel).not.toHaveAttribute("hidden");

    firstButton.focus();
    fireEvent.keyDown(firstButton, { key: "ArrowDown" });
    expect(document.activeElement).toBe(secondButton);

    fireEvent.keyDown(secondButton, { key: "ArrowUp" });
    expect(document.activeElement).toBe(firstButton);

    fireEvent.keyDown(firstButton, { key: "End" });
    const lastButton = screen.getByRole("button", {
      name: "What should I do if I am in immediate danger?",
    });
    expect(document.activeElement).toBe(lastButton);

    fireEvent.keyDown(lastButton, { key: "Home" });
    expect(document.activeElement).toBe(firstButton);

    fireEvent.click(firstButton);
    expect(firstButton).toHaveAttribute("aria-expanded", "false");
    expect(panel).toHaveAttribute("hidden");
  });

  it("filters across questions and answers and displays a clear empty-search message", () => {
    renderFaqPage();

    const searchInput = screen.getByLabelText("Search questions and answers");

    // "112" appears in the answer of the urgent support question
    fireEvent.change(searchInput, { target: { value: "112" } });
    expect(
      screen.getByRole("button", { name: "What should I do if I am in immediate danger?" })
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "What is Mentovya?" })
    ).not.toBeInTheDocument();
    expect(screen.getByText("1 matching question found.")).toBeInTheDocument();

    // Non-matching search shows clear empty state
    fireEvent.change(searchInput, { target: { value: "zzzz-no-match" } });
    expect(screen.getByText("No matching questions found")).toBeInTheDocument();
    expect(screen.getByText(/No FAQ items matched/)).toBeInTheDocument();

    // Resetting search from empty state restores all questions
    fireEvent.click(screen.getByRole("button", { name: "Show all questions" }));
    expect(screen.getByRole("button", { name: "What is Mentovya?" })).toBeInTheDocument();

    // Clear search icon button in input also clears the query
    fireEvent.change(searchInput, { target: { value: "PHQ-9" } });
    fireEvent.click(screen.getByRole("button", { name: "Clear search" }));
    expect(searchInput).toHaveValue("");
    expect(screen.getByRole("button", { name: "What is Mentovya?" })).toBeInTheDocument();
  });

  it("links to confirmed internal routes and authoritative external links without unverified claims", () => {
    renderFaqPage();

    // Open items with links
    fireEvent.click(screen.getByRole("button", { name: "Who can see my conversations?" }));
    fireEvent.click(screen.getByRole("button", { name: "What are GAD-7 and PHQ-9?" }));
    fireEvent.click(screen.getByRole("button", { name: "How can I request counselor support?" }));
    fireEvent.click(
      screen.getByRole("button", { name: "What should I do if I am in immediate danger?" })
    );

    const privacyLink = screen.getByRole("link", { name: "Privacy information" });
    expect(privacyLink).toHaveAttribute("href", "/privacy");

    const consentLink = screen.getByRole("link", { name: "AI interaction consent" });
    expect(consentLink).toHaveAttribute("href", "/consent");

    const supportLink = screen.getByRole("link", { name: "counseling or support area" });
    expect(supportLink).toHaveAttribute("href", "/support");

    const nhsLink = screen.getByRole("link", {
      name: "Learn more about how PHQ-9 fits into clinical assessment",
    });
    expect(nhsLink).toHaveAttribute(
      "href",
      "https://www.england.nhs.uk/wp-content/uploads/2018/06/nhs-talking-therapies-manual-v8.pdf#page=118"
    );
    expect(nhsLink).toHaveAttribute("target", "_blank");
    expect(nhsLink).toHaveAttribute("rel", "noopener noreferrer");

    const erssLink = screen.getByRole("link", {
      name: "India’s Ministry of Home Affairs: ERSS 112",
    });
    expect(erssLink).toHaveAttribute(
      "href",
      "https://www.mha.gov.in/emergency-response-support-system-erss"
    );
    expect(erssLink).toHaveAttribute("target", "_blank");
    expect(erssLink).toHaveAttribute("rel", "noopener noreferrer");

    const pageText = document.body.textContent;
    expect(pageText).not.toMatch(/GoEmotions|RoBERTa|XGBoost|automatic counselor escalation/i);
  });
});
