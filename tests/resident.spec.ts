import { test, expect } from "@playwright/test";
import { execFileSync } from "node:child_process";
test("Concurrent ballot edits cannot combine credits or replace a newer receipt", async ({
  request,
}) => {
  const url = "/api/civic";
  const post = (data: Record<string, unknown>) =>
    request.post(url, { headers: { "x-decide-chennai": "1" }, data });
  await expect(
    await post({
      action: "register",
      email: "race-" + Date.now() + "@example.test",
      password: "temporary-test-password",
    }),
  ).toBeOK();
  const profile = await post({
    action: "profile",
    name: "Demo member",
    area: "Adyar",
  });
  const { data } = await profile.json();
  if (data.round.closed) {
    // The other end-to-end test finalised this isolated round. Validate server-side closure too.
    const resp = await post({
      action: "vote",
      stamp: data.stamp,
      receipt: "",
      votes: { [data.round.ids[0]]: 1 },
    });
    expect(resp.status()).toBe(400);
    return;
  }
  const cast = (idx: number) =>
    post({
      action: "vote",
      stamp: data.stamp,
      receipt: "",
      votes: { [data.round.ids[idx]]: 10 },
    });
  const replies = await Promise.all([cast(0), cast(1)]);
  expect(replies.map((x) => x.status()).sort()).toEqual([200, 409]);
  const me = await (await request.get(url)).json();
  expect(Object.values(me.votes)).toEqual([10]);
  const withdrawal = await post({
    action: "vote",
    stamp: data.stamp,
    receipt: me.receipt,
    votes: {},
  });
  expect(withdrawal.ok()).toBeTruthy();
});

test("A resident publishes, discusses and votes, then an organiser finalises the round", async ({
  page,
}) => {
  const issues: string[] = [];
  page.on("pageerror", (e) => issues.push(e.message));
  const email = "pilot-" + Date.now() + "@example.test";
  const button = (s: string) =>
    page.getByRole("button", { name: s, exact: true });
  const link = (s: string) =>
    page.getByRole("link", { name: s, exact: true }).first();
  const body = page.locator("body");
  await page.goto("/");
  await button("Choose your city").click();
  await page
    .getByRole("dialog")
    .getByRole("link", { name: /Chennai/ })
    .click();
  await expect(page.locator(".spaceCard")).toHaveCount(4);
  await page.goto("/explore");
  await expect(page.locator(".card")).toHaveCount(9);
  await button("Water").click();
  await expect(page.locator(".card").first()).toContainText("Lake");
  await button("All projects").click();
  await link("Sign in").click();
  await link("New here? Create an account").click();
  await page.getByLabel("Public display name").fill("Test Resident");
  await page.getByLabel("Neighbourhood").fill("Adyar");
  await page.getByLabel("Email address").fill(email);
  await page.locator("input[type=password]").fill("Standalone-test-pass");
  await page.getByRole("checkbox").check();
  await button("Create account").click();
  await expect(page.getByText("Welcome, Test Resident")).toBeVisible();
  await page.reload();
  await expect(page.getByText("Welcome, Test Resident")).toBeVisible();
  await link("Propose an idea").click();
  await page.getByLabel("Project title").fill("Extend the reading garden");
  await page
    .getByLabel("What problem do you see?")
    .fill("The public garden does not have enough sheltered places to read.");
  await page
    .getByLabel("Your proposed solution")
    .fill("Use an existing verandah to provide a free outdoor reading area.");
  await button("Next").click();
  await expect(page.getByText("Pin the location")).toBeVisible();
  await button("Next").click();
  await page.getByLabel("Total in rupees").fill("120000");
  await button("Next").click();
  await page.locator("input[type=file]").setInputFiles("public/photos/3.jpg");
  await button("Next").click();
  await expect(page.getByText(/Basic checks passed/)).toBeVisible();
  await button("Next").click();
  await button("Publish proposal").click();
  await expect(page.locator("h1")).toContainText("Extend the reading");
  await expect(page.locator(".projectImage img")).toHaveJSProperty(
    "complete",
    true,
  );
  await button("Discussion").click();
  await page
    .getByLabel("Comment", { exact: true })
    .fill("We could share the books at the end of the day.");
  await button("Post comment").click();
  await expect(page.locator(".comment p")).toContainText("share the books");
  await link("Discussions").click();
  await button("New discussion").click();
  await page
    .getByLabel("Title", { exact: true })
    .fill("Should we add a reading corner?");
  await page
    .getByLabel("Details", { exact: true })
    .fill("Would a library garden be useful in this area?");
  await button("Publish").click();
  await expect(page.locator("h1")).toContainText("reading corner");
  await page.goto("/voting");
  await expect(page.locator(".avatar")).toBeVisible();
  const plus = page.locator('button[aria-label^="Add vote"]');
  for (let i = 0; i < 8; i++) await plus.first().click();
  for (let i = 0; i < 6; i++) await plus.nth(1).click();
  await expect(plus.nth(2)).toBeDisabled();
  await button("Review ballot").click();
  await button("Submit ballot").click();
  await expect(page.getByText("Ballot saved", { exact: true })).toBeVisible();
  await button("Close").click();
  await page.reload();
  await expect(page.locator(".wallet")).toContainText("100/100");
  await page.goto("/results");
  await expect(body).toContainText("Individual scores stay hidden");
  await page.goto("/admin");
  await expect(body).toContainText("Authorised organisers only");
  execFileSync(process.execPath, ["scripts/admin.mjs", email]);
  await page.reload();
  await link("Technical review").click();
  await page
    .locator("label")
    .filter({ hasText: "Public note" })
    .first()
    .locator("input")
    .fill("Verified the pilot estimate");
  await button("Approve for next round").first().click();
  await expect(
    page.getByRole("alert").filter({ hasText: "Saved" }),
  ).toBeVisible();
  await page
    .locator(".side")
    .getByRole("link", { name: "Voting", exact: true })
    .click();
  await button("Finalise results").click();
  await button("Confirm").click();
  await expect(body).toContainText("Open a new round");
  await page.goto("/results");
  await expect(body).toContainText("8 votes");
  await expect(body).toContainText("6 votes");
  await page.goto("/auth/logout");
  await expect(link("Sign in")).toBeVisible();
  await expect(page.locator(".avatar")).toHaveCount(0);
  expect(issues).toEqual([]);
});
test("Layout, language and direct routes", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  for (const width of [320, 375, 390, 430, 768, 1024, 1280, 1440, 1920]) {
    await page.setViewportSize({ width, height: 910 });
    await page.goto("/?city=chennai");
    await page.waitForSelector(".spaceGrid");
    await page.waitForTimeout(200);
    expect(
      await page.evaluate(() => document.body.scrollWidth <= window.innerWidth),
    ).toBe(true);
    expect(
      await page
        .locator(".spaceCard")
        .first()
        .evaluate((x) => x.clientWidth >= x.scrollWidth - 2),
    ).toBe(true);
  }
  await page.getByLabel("Language", { exact: true }).click();
  await page.getByRole("button", { name: "தமிழ்", exact: true }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "ta");
  await page.getByLabel("Language", { exact: true }).click();
  await page.getByRole("button", { name: "English", exact: true }).click();
  for (const route of [
    "/map",
    "/budget",
    "/budget/simulator",
    "/transparency",
    "/implementation",
    "/discussions/forum-0",
    "/projects/DCH-2027-000001",
    "/how-it-works",
    "/about",
    "/privacy",
  ]) {
    await page.goto(route, { waitUntil: "domcontentloaded" });
    await page.waitForSelector("main");
    await page.waitForTimeout(350);
    await expect(page.locator("body")).not.toContainText("Page unavailable");
  }
  expect(errors).toEqual([]);
});
test("Switch cities, join, save, apply, report, and get a source-reviewed digest", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const email = "india-" + Date.now() + "@example.test";
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true }).first();
  const link = (name: string) =>
    page.getByRole("link", { name, exact: true }).first();
  await page.goto("/auth/register?city=mumbai");
  await page.getByLabel("Public display name").fill("Mira R");
  await page.getByLabel("Neighbourhood").fill("Dadar");
  await page.getByLabel("Email address").fill(email);
  await page.locator("input[type=password]").fill("Standalone-test-pass");
  await page.getByRole("checkbox").check();
  await button("Create account").click();
  await expect(page.getByText("Welcome, Mira R")).toBeVisible();
  await link("Home").click();
  await link("Explore projects").click();
  await button("Save").click();
  await expect(button("Remove bookmark")).toBeVisible();
  await link("Voting").click();
  await page.locator('button[aria-label^="Add vote"]').first().click();
  await button("Mumbai").click();
  await page
    .getByRole("dialog")
    .getByText("Bengaluru", { exact: false })
    .first()
    .click();
  await link("Voting").click();
  await expect(page.locator(".wallet .ring strong")).toHaveText("100");
  await link("Projects").click();
  await expect(page.locator(".card").first()).toContainText("Jayanagar");
  await expect(button("Remove bookmark")).toHaveCount(0);
  await button("Bengaluru").click();
  await page
    .getByRole("dialog")
    .getByText("Mumbai", { exact: false })
    .first()
    .click();
  await link("Voting").click();
  await expect(page.locator(".wallet .ring strong")).toHaveText("99");
  await link("Projects").click();
  await expect(button("Remove bookmark")).toBeVisible();
  await link("Communities").click();
  await button("Join community").click();
  await expect(button("Leave community")).toBeVisible();
  await link("Volunteer").click();
  await link("View details").click();
  await button("Apply to volunteer").click();
  await page.getByLabel("Skills or interests").fill("Fieldwork");
  await page.getByLabel("Availability").fill("Full shift");
  await page.getByRole("dialog").getByRole("checkbox").check();
  await button("Submit application").click();
  await expect(link("Applied · View registration")).toBeVisible();
  await page.goto("/challenges?city=mumbai");
  await page.getByLabel("Public landmark or street").fill("Station");
  await page
    .getByLabel("What did you see and when?")
    .fill("The ramp is too steep for wheelchairs.");
  await button("Send for review").click();
  await expect(page.getByText(/Pending ·/)).toBeVisible();
  execFileSync(process.execPath, ["scripts/admin.mjs", email]);
  await page.goto("/discussions/forum-0?city=mumbai");
  await button("Extract comments").click();
  await button("Approve and publish").click();
  await expect(page.getByText("Reviewed discussion summary")).toBeVisible();
  await button("Source 1").click();
  expect(errors).toEqual([]);
});

test("Landing page supports reduced motion, the city picker and a practice ballot", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/");
  await expect(
    page.getByRole("button", { name: "Play background video" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Next spotlight" }).click();
  await expect(page.locator(".di-feature")).toHaveAttribute(
    "href",
    /city=mumbai/,
  );
  await page.getByRole("button", { name: "Choose your city" }).click();
  await expect(page.getByRole("dialog").getByRole("link")).toHaveCount(5);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page
    .getByRole("button", { name: "Add a vote for Park renewal" })
    .click();
  await expect(page.getByRole("status")).toContainText("39 credits left");
  await page.getByRole("button", { name: "Reset" }).click();
  await expect(page.getByRole("status")).toContainText("100 credits left");
  await page
    .getByRole("button", { name: "Does a vote guarantee funding?" })
    .click();
  await expect(
    page.getByText(/A practice vote has no financial effect/),
  ).toBeVisible();
});
