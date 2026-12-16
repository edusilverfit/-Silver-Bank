import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, test } from "vitest";
import { useBrowserNavigation } from "./useBrowserNavigation";

describe("useBrowserNavigation", () => {
  beforeEach(() => {
    window.history.replaceState({}, "", "/");
  });

  test("initializes with the current browser path", () => {
    window.history.replaceState({}, "", "/login");

    const { result } = renderHook(() => useBrowserNavigation());

    expect(result.current.currentPath).toBe("/login");
  });

  test("navigates to a new path and updates the browser history", () => {
    const { result } = renderHook(() => useBrowserNavigation());

    act(() => {
      result.current.navigate("/forgot-password");
    });

    expect(result.current.currentPath).toBe("/forgot-password");
    expect(window.location.pathname).toBe("/forgot-password");
  });

  test("updates the current path when browser history changes", () => {
    const { result } = renderHook(() => useBrowserNavigation());

    act(() => {
      window.history.pushState({}, "", "/register");
      window.dispatchEvent(new PopStateEvent("popstate"));
    });

    expect(result.current.currentPath).toBe("/register");
  });
});
