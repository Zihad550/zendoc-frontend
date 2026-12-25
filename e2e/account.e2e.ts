import { expect, login, openDashboard, test } from "./fixtures";

test("the login form shows validation and server messages", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("Password").fill("abc");
  await page.getByRole("button", { name: "Login" }).click();
  await expect(page.getByLabel("Email")).toHaveAttribute("aria-invalid", "true");
  await expect(page.getByLabel("Password")).toHaveAttribute(
    "aria-invalid",
    "true",
  );
  await page.getByLabel("Email").fill("unknown@example.test");
  await page.getByLabel("Password").fill("password123");
  await page.getByRole("button", { name: "Login" }).click();
  await expect(page.getByRole("alert").first()).toContainText(
    "Invalid email or password",
  );
});

test("the login page leads to registration and password reset", async ({
  page,
}) => {
  await page.goto("/login");
  await page.getByRole("link", { name: "Create an account" }).click();
  await expect(page).toHaveURL("/register");
  await page.getByRole("link", { name: "Login" }).click();
  await expect(page).toHaveURL("/login");
  await page.getByRole("link", { name: "Forgot Password?" }).click();
  await expect(page).toHaveURL("/forgot-password");
  await page.getByRole("button", { name: "forgot Password" }).click();
  await expect(
    page.getByText("Please enter a valid email address!"),
  ).toBeVisible();
});

test("a new patient registers through the server action", async ({ page }) => {
  await page.goto("/register");
  await page.getByRole("button", { name: "Register" }).click();
  await expect(page.getByText("Please enter your name!")).toBeVisible();
  await page.getByLabel("Name").fill("Rafi Ahmed");
  await page.getByLabel("Email").fill("new.patient@example.test");
  await page.getByLabel("Password").fill("password123");
  await page.getByLabel("Contact Number").fill("01700000009");
  await page.getByLabel("Address").fill("12 Lake Road, Dhaka");
  await page.getByRole("button", { name: "Register" }).click();
  await expect(page).toHaveURL("/");
  await expect(page.getByText("Logged in successfully")).toBeVisible();
});

test("dashboard pages send a visitor without a login to home", async ({
  page,
}) => {
  await page.goto("/dashboard/admin/doctors");
  await expect(page).toHaveURL("/");
  await expect(
    page.getByRole("banner").getByRole("link", { name: "Login" }),
  ).toBeVisible();
});

test("a user logs out from the header menu", async ({ page }) => {
  await login(page, "patient@example.test");
  const header = page.getByRole("banner");
  await header.getByRole("button", { name: "P", exact: true }).click();
  await page.getByRole("menuitem", { name: "Logout" }).click();
  await expect(header.getByRole("link", { name: "Login" })).toBeVisible();
});

test("an admin moves through the dashboard", async ({ page }) => {
  await openDashboard(page, "admin@example.test");
  await expect(page).toHaveURL("/dashboard/admin");
  await page.getByRole("link", { name: "Doctors" }).click();
  await expect(page).toHaveURL("/dashboard/admin/doctors");
  await expect(
    page.getByRole("gridcell", { name: "Dr. Amina Rahman" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Specialties" }).click();
  await expect(page).toHaveURL("/dashboard/admin/specialties");
  await expect(page.getByRole("gridcell", { name: "Neurology" })).toBeVisible();
});

test("an admin creates a schedule, also after a date is cleared", async ({
  page,
}) => {
  await openDashboard(page, "admin@example.test");
  await page.getByRole("link", { name: "Schedules" }).click();
  await expect(page).toHaveURL("/dashboard/admin/schedules");
  await expect(page.getByRole("row")).toHaveCount(3);
  await page.getByRole("button", { name: "Create Schedule" }).click();
  const dialog = page.getByRole("dialog", { name: "Create Schedule" });
  const startDate = dialog.getByRole("group", { name: "Start Date" });
  await startDate.getByRole("spinbutton", { name: "Month" }).click();
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.press("Delete");
  await expect(startDate).toBeVisible();
  await dialog.getByRole("button", { name: "close" }).click();
  await expect(dialog).toBeHidden();

  await page.getByRole("button", { name: "Create Schedule" }).click();
  await dialog.getByRole("button", { name: "Create" }).click();
  await expect(
    page.getByText("Schedules created successfully!"),
  ).toBeVisible();
  await expect(dialog).toBeHidden();
});

test("a doctor sees the profile, the edit dialog and the schedules", async ({
  page,
}) => {
  await openDashboard(page, "doctor@example.test");
  await expect(page).toHaveURL("/dashboard/doctor");
  await page.getByRole("link", { name: "Profile" }).click();
  await expect(page).toHaveURL("/dashboard/doctor/profile");
  await expect(page.getByText("Dr. Amina Rahman").first()).toBeVisible();
  await page.getByRole("button", { name: "Edit Profile" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByText("Cardiology")).toBeVisible();
  await dialog.getByRole("combobox").filter({ hasText: "Cardiology" }).click();
  await page.getByRole("option", { name: "Neurology" }).click();
  await page.keyboard.press("Escape");
  await expect(
    dialog.getByRole("combobox").filter({ hasText: "Neurology" }),
  ).toBeVisible();
  await dialog.getByRole("button", { name: "close" }).click();
  await expect(dialog).toBeHidden();
  await page.getByRole("link", { name: "Schedules" }).click();
  await expect(page).toHaveURL("/dashboard/doctor/schedules");
  await expect(page.getByRole("row")).toHaveCount(3);
});

test("a patient opens the video page from an appointment", async ({ page }) => {
  await openDashboard(page, "patient@example.test");
  await page.getByRole("link", { name: "Appointments" }).click();
  await expect(page).toHaveURL("/dashboard/patient/appointments");
  await page
    .getByRole("row", { name: /Dr\. Amina Rahman/ })
    .getByRole("link")
    .click();
  await expect(page).toHaveURL("/video?videoCallingId=call-1");
  await expect(page.getByRole("button", { name: "Start Call" })).toBeVisible();
});

test("a super admin opens the user list", async ({ page }) => {
  await openDashboard(page, "superadmin@example.test");
  await page.getByRole("link", { name: "Manage Users" }).click();
  await expect(page).toHaveURL(/\/dashboard\/super_admin\/manage-users/);
  await expect(
    page.getByRole("gridcell", { name: /doctor@example\.test/ }),
  ).toBeVisible();
});
