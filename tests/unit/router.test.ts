import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { nextTick } from "vue";
import { createAppRouter } from "../../src/router";

const stubScrollTo = () => vi.spyOn(window, "scrollTo").mockReturnValue(undefined);

const appendHeading = (): HTMLHeadingElement => {
  const heading = document.createElement("h1");
  heading.tabIndex = -1;
  heading.textContent = "View title";
  document.body.append(heading);
  return heading;
};

describe("createAppRouter", () => {
  beforeEach(() => {
    document.title = "";
  });

  afterEach(() => {
    document.body.replaceChildren();
  });

  it("declares the routes of section 7.1 with their titles", () => {
    const routes = createAppRouter()
      .getRoutes()
      .map((route) => `${route.path} ${String(route.name)} ${route.meta.title}`)
      .sort();
    expect(routes).toStrictEqual([
      "/ converter md2",
      "/:pathMatch(.*)* not-found Page not found - md2",
      "/legal legal Legal notice - md2",
      "/privacy privacy Privacy - md2",
    ]);
  });

  it.each([
    ["/", "converter"],
    ["/legal", "legal"],
    ["/privacy", "privacy"],
    ["/nope", "not-found"],
    ["/legal/extra/segments", "not-found"],
  ])("resolves %s to the %s route", (path, name) => {
    expect(createAppRouter().resolve(path).name).toBe(name);
  });

  it("sets the title on the first navigation without scrolling or moving focus", async () => {
    const scrollTo = stubScrollTo();
    const heading = appendHeading();
    const router = createAppRouter();
    await router.push("/");
    await nextTick();
    expect(document.title).toBe("md2");
    expect(scrollTo).not.toHaveBeenCalled();
    expect(document.activeElement).not.toBe(heading);
  });

  it.each([
    ["/legal", "Legal notice - md2"],
    ["/privacy", "Privacy - md2"],
    ["/missing/page", "Page not found - md2"],
  ])(
    "sets the title, scrolls to the top and focuses the h1 after navigating to %s",
    async (path, title) => {
      const scrollTo = stubScrollTo();
      const router = createAppRouter();
      await router.push("/");
      const heading = appendHeading();
      await router.push(path);
      await nextTick();
      expect(document.title).toBe(title);
      expect(scrollTo.mock.calls).toStrictEqual([[{ top: 0, left: 0 }]]);
      expect(document.activeElement).toBe(heading);
    },
  );

  it("changes nothing when the navigation fails", async () => {
    const scrollTo = stubScrollTo();
    const router = createAppRouter();
    await router.push("/legal");
    document.title = "Unchanged";
    await router.push("/legal");
    await nextTick();
    expect(document.title).toBe("Unchanged");
    expect(scrollTo).not.toHaveBeenCalled();
  });

  it("navigates safely when the view has no h1", async () => {
    stubScrollTo();
    const router = createAppRouter();
    await router.push("/");
    await router.push("/privacy");
    await nextTick();
    expect(document.title).toBe("Privacy - md2");
    expect(document.activeElement).toBe(document.body);
  });
});
