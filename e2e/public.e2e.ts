import { expect, test } from "./fixtures";

const pages = [
  ["/", "Healthier Hearts"],
  ["/doctors", "Find Specialists for Your Health Needs"],
  ["/doctors/doctor-1", "Dr. Amina Rahman"],
  ["/consultation", "Healthcare at Your Fingertips"],
  ["/services", "Our Healthcare Services"],
  ["/health-plans", "Discover Our Health Plans"],
  ["/pricing", "Healthcare Plans for Every Need"],
  ["/about-us", "We Care About Your Health"],
  ["/history", "Our Journey Through Time"],
  ["/contact-us", "Get in Touch"],
  ["/faq", "Frequently Asked Questions"],
  ["/privacy-policy", "Privacy Policy"],
  ["/terms-conditions", "Terms & Conditions"],
  ["/sitemap", "Sitemap"],
  ["/login", "Login ZenDoc"],
  ["/register", "Patient Register"],
  ["/forgot-password", "Forgot Password"],
  ["/payment?status=success", "Payment Successful"],
  ["/payment?status=failed", "Payment Failed"],
  ["/profile", "Profile Settings"],
] as const;

for (const [path, heading] of pages) {
  test(`${path} shows its main content`, async ({ page }) => {
    await page.goto(path);
    await expect(
      page.getByRole("heading", { name: heading }).first(),
    ).toBeVisible();
  });
}

test("the video page waits for the user before it starts a call", async ({
  page,
}) => {
  await page.goto("/video?videoCallingId=call-1");
  await expect(page.getByRole("button", { name: "Start Call" })).toBeVisible();
});

test("the reset password page shows its form", async ({ page }) => {
  await page.goto("/reset-password?id=user-1&token=mock");
  await expect(page.getByLabel("New Password")).toBeVisible();
});

test("the header links and dropdown menus change the page", async ({ page }) => {
  await page.goto("/");
  const header = page.getByRole("banner");
  // ModeToggle returns null until client hydration sets the color scheme, then
  // mounts and shifts the header links; wait for it before clicking.
  await expect(
    header.getByRole("button", { name: "Change theme" }),
  ).toBeVisible();
  await header.getByRole("link", { name: "Doctors" }).click();
  await expect(page).toHaveURL("/doctors");
  await expect(page.getByText("Dr. Karim Hossain")).toBeVisible();

  await header.getByRole("link", { name: "Consultation" }).click();
  await expect(page).toHaveURL("/consultation");
  await expect(
    page.getByRole("heading", { name: "Healthcare at Your Fingertips" }),
  ).toBeVisible();

  await header.getByText("Services", { exact: true }).click();
  await page.getByRole("menuitem", { name: "Pricing" }).click();
  await expect(page).toHaveURL("/pricing");
  await expect(
    page.getByRole("heading", { name: "Healthcare Plans for Every Need" }),
  ).toBeVisible();

  await header.getByText("About", { exact: true }).click();
  await page.getByRole("menuitem", { name: "Our History" }).click();
  await expect(page).toHaveURL("/history");
  await expect(
    page.getByRole("heading", { name: "Our Journey Through Time" }),
  ).toBeVisible();
});

test("the footer links change the page", async ({ page }) => {
  await page.goto("/");
  for (const [link, path, heading] of [
    ["Health Plans", "/health-plans", "Discover Our Health Plans"],
    ["Contact Us", "/contact-us", "Get in Touch"],
    ["Terms & Conditions", "/terms-conditions", "Terms & Conditions"],
    ["Sitemap", "/sitemap", "Sitemap"],
  ] as const) {
    // The footer has no landmark role. Its links are the last on the page.
    await page.getByRole("link", { name: link }).last().click();
    await expect(page).toHaveURL(path);
    await expect(
      page.getByRole("heading", { name: heading }).first(),
    ).toBeVisible();
  }
});

test("a visitor opens a doctor, then uses back and forward", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "View All Doctors" }).click();
  await expect(page).toHaveURL("/doctors");
  await page.locator('a[href="/doctors/doctor-2"]').first().click();
  await expect(page).toHaveURL("/doctors/doctor-2");
  await expect(
    page.getByRole("heading", { name: "Dr. Karim Hossain" }),
  ).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL("/doctors");
  await expect(page.getByText("Dr. Nadia Islam")).toBeVisible();
  await page.goForward();
  await expect(page).toHaveURL("/doctors/doctor-2");
  await expect(
    page.getByRole("heading", { name: "Dr. Karim Hossain" }),
  ).toBeVisible();
});

test("the doctor search filters the list", async ({ page }) => {
  await page.goto("/doctors");
  await expect(page.getByText("Dr. Karim Hossain")).toBeVisible();
  await page.getByRole("textbox").first().fill("Nadia");
  await expect(page.getByText("Dr. Karim Hossain")).toBeHidden();
  await expect(page.getByText("Dr. Nadia Islam")).toBeVisible();
});

test("the health plan tabs and the FAQ accordion respond", async ({ page }) => {
  await page.goto("/health-plans");
  const tabs = page.getByRole("tab");
  await expect(tabs.first()).toHaveAttribute("aria-selected", "true");
  await tabs.nth(1).click();
  await expect(tabs.nth(1)).toHaveAttribute("aria-selected", "true");

  await page.goto("/faq");
  const question = page.getByRole("button", {
    name: "How do I create an account on ZenDoc?",
  });
  await expect(question).toHaveAttribute("aria-expanded", "false");
  await question.click();
  await expect(question).toHaveAttribute("aria-expanded", "true");
});

test("the theme menu changes the color scheme", async ({ page }) => {
  await page.goto("/");
  const toggle = page.getByRole("banner").getByRole("button", {
    name: "Change theme",
  });
  const background = () =>
    page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  await toggle.click();
  await page.getByText("Easy on the eyes").click();
  await expect(toggle).toHaveText("Dark");
  await expect.poll(background).toBe("rgb(18, 18, 18)");
  await toggle.click();
  await page.getByText("Bright and clear interface").click();
  await expect(toggle).toHaveText("Light");
  await expect.poll(background).toBe("rgb(255, 255, 255)");
});

test("text in the stats banner stays white", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText("Expert Doctors")).toHaveCSS(
    "color",
    "rgb(255, 255, 255)",
  );
});

test("a consultation goes from the doctor step to the details step", async ({
  page,
}) => {
  await page.goto("/consultation");
  await page.getByRole("button", { name: /Dr\. Amina Rahman/ }).click();
  await page.getByRole("button", { name: "Next" }).click();
  await expect(page.getByRole("button", { name: "Back" })).toBeEnabled();
  await expect(page.getByText("Select a Doctor")).toBeHidden();
});

test("an unknown address shows the not-found page", async ({ page }) => {
  await page.goto("/");
  // The 404 document itself makes the browser log an error, so this test
  // checks the status and reaches the page from a client component link.
  const response = await page.request.get("/no-such-page");
  expect(response.status()).toBe(404);
  expect(await response.text()).toContain("Oops! Page not found.");
  await page.getByRole("link", { name: "Careers" }).click();
  await expect(page).toHaveURL("/careers");
  await expect(
    page.getByRole("heading", { name: "Oops! Page not found." }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Home" }).click();
  await expect(page).toHaveURL("/");
});

test.describe("phone", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("the menu drawer changes the page and closes", async ({ page }) => {
    await page.goto("/");
    const header = page.getByRole("banner");
    await expect(header.getByRole("link", { name: "Doctors" })).toBeHidden();
    await header.getByRole("button").last().click();
    const drawer = page.getByRole("dialog");
    await drawer.getByRole("link", { name: "Health Plans" }).click();
    await expect(page).toHaveURL("/health-plans");
    await expect(drawer).toBeHidden();
    await expect(
      page.getByRole("heading", { name: "Discover Our Health Plans" }),
    ).toBeVisible();
  });
});
