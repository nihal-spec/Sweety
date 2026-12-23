import { render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { AuthProvider } from "@/context/AuthContext";
import NotFoundPage from "../NotFoundPage";

function renderNotFoundPage() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <MemoryRouter initialEntries={["/does-not-exist"]}>
          <NotFoundPage />
        </MemoryRouter>
      </AuthProvider>
    </QueryClientProvider>,
  );
}

describe("NotFoundPage", () => {
  it("shows a friendly 404 message and a way back for visitors", () => {
    renderNotFoundPage();

    expect(screen.getByRole("heading", { name: /this page wandered off/i })).toBeInTheDocument();
    const link = screen.getByRole("link", { name: /go to login/i });
    expect(link).toHaveAttribute("href", "/login");
  });
});
