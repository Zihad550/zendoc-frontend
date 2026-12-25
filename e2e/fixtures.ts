import { test as base, expect, type Page } from "@playwright/test";

const isLocal = (url: URL) =>
  url.hostname === "localhost" || url.hostname === "127.0.0.1";

const PIXEL =
  '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300"/>';

export const test = base.extend<{ page: Page }>({
  page: async ({ page }, provide) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => {
      if (message.type() !== "error") return;
      const { url } = message.location();
      // The footer links to /careers, but the app has no such page. Next.js
      // prefetches the link and gets a 404.
      if (url.includes("/careers") && message.text().includes("404")) return;
      // The profile page uses sample avatar addresses that have no handler.
      if (url.includes("/api/placeholder/")) return;
      // The Agora package reads "window" on the server, so a direct load of
      // /video answers 500 and React then renders the page in the browser.
      if (new URL(url || "http://none").pathname === "/video") return;
      errors.push(`${message.text()} (${url})`);
    });
    // No request leaves the machine, also not through the image optimizer.
    await page.route(
      (url) => !isLocal(url),
      (route) => route.fulfill({ contentType: "text/plain", body: "" }),
    );
    await page.route(/\/_next\/image\?url=http/, (route) =>
      route.fulfill({ contentType: "image/svg+xml", body: PIXEL }),
    );
    await provide(page);
    expect(errors).toEqual([]);
  },
});

export { expect };

export const login = async (page: Page, email: string) => {
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill("password123");
  await page.getByRole("button", { name: "Login" }).click();
  await expect(page).toHaveURL("/");
  await expect(page.getByText("Logged in successfully")).toBeVisible();
};

export const openDashboard = async (page: Page, email: string) => {
  await login(page, email);
  await page
    .getByRole("banner")
    .getByRole("button", { name: email.charAt(0).toUpperCase(), exact: true })
    .click();
  await page.getByRole("menuitem", { name: "Dashboard" }).click();
};
