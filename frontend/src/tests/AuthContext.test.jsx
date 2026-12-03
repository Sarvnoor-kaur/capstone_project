import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AuthProvider, useAuth } from "../context/AuthContext.jsx";

const AuthControls = () => {
  const { login, logout } = useAuth();

  return (
    <>
      <button onClick={() => login("test-token", { _id: "student-1", role: "student" })}>
        Log in
      </button>
      <button onClick={logout}>Log out</button>
    </>
  );
};

describe("AuthContext", () => {
  it("preserves student chat history when logging out", () => {
    localStorage.clear();

    render(
      <AuthProvider>
        <AuthControls />
      </AuthProvider>
    );

    fireEvent.click(screen.getByRole("button", { name: "Log in" }));
    localStorage.setItem(
      "aiChatMessages_student-1",
      JSON.stringify([{ role: "user", content: "Saved message" }])
    );

    fireEvent.click(screen.getByRole("button", { name: "Log out" }));

    expect(localStorage.getItem("token")).toBeNull();
    expect(localStorage.getItem("user")).toBeNull();
    expect(localStorage.getItem("aiChatMessages_student-1")).not.toBeNull();
  });
});
