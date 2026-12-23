import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

afterEach(() => {
  cleanup();
  try {
    // Node 26 exposes an experimental global localStorage that can be
    // undefined without a flag; jsdom's window.localStorage is the real one.
    window.localStorage.clear();
  } catch {
    // Storage is not needed for cleanup when the test environment lacks it.
  }
});
