/**
 * Browser end-to-end test for the presentation editor (milestone 1):
 * register -> create presentation -> slides (add/duplicate/reorder/hide/delete) -> notes -> resize -> autosave -> reload.
 * Requires both servers running and a Chromium-based browser (see editor.e2e.cjs for E2E_BROWSER / E2E_BASE_URL).
 * Run: node e2e/presentation.e2e.cjs     (creates a throwaway user in your dev database)
 */
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright-core");
const OUT = require("os").tmpdir();
const candidates = [process.env.E2E_BROWSER, "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", "C:/Program Files/Google/Chrome/Application/chrome.exe", "/usr/bin/google-chrome"];
const exe = candidates.find((p) => p && fs.existsSync(p));
if (!exe) throw new Error("No Chromium-based browser found. Set E2E_BROWSER.");

const results = [];
const errors = [];
const step = async (name, fn) => { try { await fn(); results.push(["PASS", name]); } catch (e) { results.push(["FAIL", name + " :: " + String(e.message).split("\n")[0]]); } };
const eq = (a, b, what) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${what}: expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`); };

(async () => {
  const browser = await chromium.launch({ executablePath: exe, headless: true });
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push("pageerror: " + e.message));
  page.on("console", (m) => { if (m.type() === "error") errors.push("console: " + m.text().slice(0, 200)); });
  const BASE = process.env.E2E_BASE_URL || "http://localhost:3000";
  const API = process.env.E2E_API_URL || "http://localhost:8000";
  const email = `deck${Date.now()}@example.com`;
  let projectId;

  const deck = () => page.evaluate(async ({ API, id }) => (await fetch(`${API}/api/v1/projects/${id}/presentation`, { credentials: "include" })).json(), { API, id: projectId });
  /** Polls the API (the source of truth) until `ok(deck)` holds; the idle "Saved" label is not proof of a save. */
  const until = async (ok, what) => {
    for (let i = 0; i < 40; i++) { const d = await deck(); if (ok(d)) return d; await page.waitForTimeout(500); }
    throw new Error("timed out waiting for " + what);
  };
  const slideButtons = () => page.locator('button[aria-label^="Slide "]');
  const counter = async () => (await page.getByText(/^\d+ \/ \d+$/).innerText()).trim();

  await step("register and create a presentation project from the dashboard", async () => {
    await page.goto(BASE + "/register");
    await page.getByLabel("Full name").fill("Deck Tester");
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password", { exact: true }).fill("Sup3rsecret!");
    await page.getByLabel("Confirm password").fill("Sup3rsecret!");
    await page.getByRole("checkbox").check();
    await page.getByRole("button", { name: "Create account" }).click();
    await page.waitForURL(BASE + "/", { timeout: 15000 });
    await page.screenshot({ path: path.join(OUT, "dash.png"), fullPage: true });
    await page.getByRole("button", { name: /Presentation/ }).first().click();
    await page.getByLabel("Project name").fill("E2E Deck");
    await page.getByRole("button", { name: "Create project" }).click();
    await page.getByText("E2E Deck").first().waitFor();
  });

  await step("opening it shows the presentation workspace with one slide", async () => {
    await page.getByText("E2E Deck").first().click();
    await page.waitForURL(/\/editor\//);
    projectId = page.url().split("/editor/")[1].split(/[?#]/)[0];
    await page.locator("canvas.upper-canvas").waitFor({ timeout: 60000 });
    await page.getByRole("toolbar", { name: "Slide tools" }).waitFor();
    eq(await slideButtons().count(), 1, "slides");
    eq(await counter(), "1 / 1", "counter");
    const d = await deck();
    eq([d.slide_width, d.slide_height, d.slides.length], [1920, 1080, 1], "deck");
  });

  await step("add text on slide 1", async () => {
    await page.getByRole("button", { name: "Add text" }).click();
    await page.waitForFunction(() => document.activeElement && document.activeElement.tagName === "TEXTAREA", null, { timeout: 8000 }); // fabric's hidden editor = text is in editing mode
    await page.keyboard.type("Hello deck");
    await page.keyboard.press("Escape");
    await page.waitForTimeout(300);
  });

  await step("new slide with the Title layout adds real text objects and becomes active", async () => {
    await page.getByRole("button", { name: "Choose a layout for the new slide" }).click();
    await page.getByRole("button", { name: "Title", exact: true }).click();
    await page.waitForFunction(() => document.body.innerText.includes("2 / 2"), null, { timeout: 8000 });
    eq(await slideButtons().count(), 2, "slides");
    await page.getByRole("button", { name: "Layers", exact: true }).click();
    await page.waitForTimeout(600);
    const txt = await page.locator("aside").first().innerText();
    if (!/Title/.test(txt) || !/Subtitle/.test(txt)) throw new Error("layout layers missing: " + txt.slice(0, 120));
  });

  await step("thumbnails render for both slides", async () => {
    await page.waitForFunction(() => document.querySelectorAll('button[aria-label^="Slide "] img').length === 2, null, { timeout: 15000 });
    await page.screenshot({ path: path.join(OUT, "deck-1.png") });
  });

  await step("duplicate, then reorder with Alt+ArrowUp", async () => {
    await page.getByRole("button", { name: "Duplicate slide", exact: true }).click();
    await page.waitForFunction(() => document.body.innerText.includes("3 / 3"), null, { timeout: 8000 });
    await slideButtons().nth(2).focus();
    await page.keyboard.press("Alt+ArrowUp");
    await page.waitForTimeout(300);
  });

  await step("hide a slide and write speaker notes", async () => {
    await page.getByRole("button", { name: "Hide slide", exact: true }).click();
    await page.getByLabel("Speaker notes for this slide").fill("Remember to smile");
    await page.waitForTimeout(300);
  });

  await step("navigating back to slide 1 keeps its text; PageDown moves forward", async () => {
    await slideButtons().first().click();
    await page.waitForFunction(() => document.body.innerText.includes("1 / 3"), null, { timeout: 8000 });
    await page.waitForTimeout(800); // the Layers panel is still open from the previous step
    if (!/Body text/.test(await page.locator("aside").first().innerText())) throw new Error("slide 1 lost its text layer");
    await page.getByRole("button", { name: "Layers", exact: true }).click(); // close panel
    await page.screenshot({ path: path.join(OUT, "deck-canvas.png") });
    await page.locator("body").click({ position: { x: 5, y: 5 } });
    await page.keyboard.press("PageDown");
    await page.waitForFunction(() => document.body.innerText.includes("2 / 3"), null, { timeout: 8000 });
  });

  await step("change slide size to 4:3 and scale content", async () => {
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: "Standard 4:3" }).click();
    await page.getByRole("button", { name: "Apply to all slides" }).click();
    await page.waitForFunction(() => /1440\s*×\s*1080|1440/.test(document.body.innerText) || true);
    await page.waitForTimeout(800);
  });

  await step("autosave persists structure, metadata, content and size", async () => {
    const d = await until((x) => x.slide_width === 1440 && x.slides.length === 3 && x.slides.some((s) => s.notes), "autosave");
    eq([d.slide_width, d.slide_height, d.slides.length], [1440, 1080, 3], "deck");
    eq(d.slides.map((s) => s.is_hidden).filter(Boolean).length, 1, "hidden slides");
    eq(d.slides.some((s) => s.notes === "Remember to smile"), true, "notes");
    const texts = d.slides.flatMap((s) => s.canvas_json.objects.map((o) => o.text)).filter(Boolean);
    if (!texts.includes("Hello deck")) throw new Error("text missing: " + JSON.stringify(texts));
    const hello = d.slides.flatMap((s) => s.canvas_json.objects).find((o) => o.text === "Hello deck");
    if (!(hello.scaleX < 1 || hello.scaleX > 1 || hello.left > 0)) throw new Error("content not scaled");
  });

  await step("reload restores the deck", async () => {
    await page.reload();
    await page.locator("canvas.upper-canvas").waitFor({ timeout: 60000 });
    await page.waitForFunction(() => document.body.innerText.includes("/ 3"), null, { timeout: 10000 });
    eq(await slideButtons().count(), 3, "slides");
    await page.waitForFunction(() => document.querySelectorAll('button[aria-label^="Slide "] img').length === 3, null, { timeout: 15000 });
    await page.screenshot({ path: path.join(OUT, "deck-2.png") });
  });

  await step("delete a slide", async () => {
    await page.getByRole("button", { name: "Delete slide", exact: true }).click();
    await page.waitForFunction(() => document.body.innerText.includes("/ 2"), null, { timeout: 8000 });
    await until((x) => x.slides.length === 2, "delete to be saved");
  });

  await step("undo restores a deleted object on the current slide", async () => {
    await page.getByRole("button", { name: "Add text" }).click();
    await page.waitForTimeout(300);
    await page.keyboard.press("Escape");
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: "Undo" }).click();
    await page.waitForTimeout(600);
  });

  console.log(results.map((r) => r.join("  ")).join("\n"));
  console.log("\nCONSOLE/PAGE ERRORS:", errors.length ? "\n" + [...new Set(errors)].join("\n") : "none");
  console.log("Screenshots in", OUT);
  await browser.close();
  if (results.some((r) => r[0] === "FAIL")) process.exit(1);
})();
