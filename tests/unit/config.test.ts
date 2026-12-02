import { afterEach, describe, expect, it, vi } from "vitest";

describe("config", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it("exposes the configuration of a valid build", async () => {
    const { appConfigResult, requireAppConfig } = await import("../../src/config");
    expect(appConfigResult.ok).toBe(true);
    expect(requireAppConfig()).toStrictEqual({
      apiBaseUrl: "http://localhost:3000",
      maxRequestBytes: 2_000_000,
      appCommit: "local",
      appVersion: "0.1.0",
    });
  });

  it("refuses to hand out the configuration of a misconfigured build", async () => {
    vi.stubEnv("VITE_API_BASE_URL", "http://localhost:3000/");
    vi.resetModules();
    const { appConfigResult, requireAppConfig } = await import("../../src/config");
    expect(appConfigResult).toStrictEqual({
      ok: false,
      issues: [
        "VITE_API_BASE_URL must be an absolute http or https URL without path or trailing slash",
      ],
    });
    expect(() => requireAppConfig()).toThrow("The build configuration is invalid.");
  });
});
