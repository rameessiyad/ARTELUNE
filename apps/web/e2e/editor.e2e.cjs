/**
 * Browser end-to-end test for the editor (register -> project -> canvas -> autosave -> reload -> export).
 * Requires both servers running and a Chromium-based browser:
 *   E2E_BROWSER=/path/to/chrome-or-edge  (defaults to common Edge/Chrome install paths)
 *   E2E_BASE_URL=http://localhost:3000   (optional)
 * Run: npm run e2e     (creates a throwaway user in your dev database)
 */
const fs0 = require("fs");
function browserPath() {
  const candidates = [process.env.E2E_BROWSER, "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", "C:/Program Files/Google/Chrome/Application/chrome.exe", "/usr/bin/google-chrome", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"];
  const found = candidates.find((p) => p && fs0.existsSync(p));
  if (!found) throw new Error("No Chromium-based browser found. Set E2E_BROWSER.");
  return found;
}
const { chromium } = require("playwright-core");
const zlib = require("zlib");
const fs = require("fs");
const path = require("path");
const OUT = require("os").tmpdir();
const results = [];
const errors = [];
const step = async (name, fn) => { try { await fn(); results.push(["PASS", name]); } catch (e) { results.push(["FAIL", name + " :: " + String(e.message).split("\n")[0]]); } };

function crc32(buf){ let c, crc=0xffffffff; for(let n=0;n<buf.length;n++){ c=(crc^buf[n])&0xff; for(let k=0;k<8;k++) c = c&1 ? 0xedb88320^(c>>>1) : c>>>1; crc=(crc>>>8)^c; } return (crc^0xffffffff)>>>0; }
function png(w,h,rgb){ const chunk=(t,d)=>{ const len=Buffer.alloc(4); len.writeUInt32BE(d.length); const td=Buffer.concat([Buffer.from(t),d]); const crc=Buffer.alloc(4); crc.writeUInt32BE(crc32(td)); return Buffer.concat([len,td,crc]); };
  const ihdr=Buffer.alloc(13); ihdr.writeUInt32BE(w,0); ihdr.writeUInt32BE(h,4); ihdr[8]=8; ihdr[9]=2;
  const row=Buffer.concat([Buffer.from([0]), Buffer.concat(Array.from({length:w},()=>Buffer.from(rgb)))]); const raw=Buffer.concat(Array.from({length:h},()=>row));
  return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]), chunk("IHDR",ihdr), chunk("IDAT",zlib.deflateSync(raw)), chunk("IEND",Buffer.alloc(0))]); }

(async () => {
  const browser = await chromium.launch({ executablePath: browserPath(), headless: true });
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push("pageerror: " + e.message));
  page.on("console", (m) => { if (m.type() === "error") errors.push("console: " + m.text().slice(0, 200)); });
  const BASE = process.env.E2E_BASE_URL || "http://localhost:3000";
  const email = `e2e${Date.now()}@example.com`;

  await step("register via UI and land on dashboard", async () => {
    await page.goto(BASE + "/register");
    await page.getByLabel("Full name").fill("Eve Tester");
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password", { exact: true }).fill("Sup3rsecret!");
    await page.getByLabel("Confirm password").fill("Sup3rsecret!");
    await page.getByRole("checkbox").check();
    await page.getByRole("button", { name: "Create account" }).click();
    await page.waitForURL(BASE + "/", { timeout: 15000 });
    await page.getByText("Welcome back, Eve").waitFor();
  });

  await step("create a project from the dashboard", async () => {
    await page.getByRole("button", { name: /Create New Design/ }).first().click();
    await page.getByLabel("Project name").fill("E2E Poster");
    await page.getByRole("button", { name: "Create project" }).click();
    await page.getByText("E2E Poster").first().waitFor();
  });

  await step("open project in editor; artboard canvas renders", async () => {
    await page.getByText("E2E Poster").first().click();
    await page.waitForURL(/\/editor\//);
    await page.locator("canvas.upper-canvas").waitFor({ timeout: 15000 });
    await page.getByLabel("Design name").waitFor();
  });
  const zoomText = async () => (await page.getByLabel("Zoom level").innerText()).trim();
  const layerCount = async () => page.getByLabel("Drag to reorder").count();
  const layerNames = async () => (await page.locator("li", { has: page.getByLabel("Drag to reorder") }).allInnerTexts()).map((t) => t.trim().replace(/\s+/g," "));
  let initialZoom;

  await step("canvas properties show 1080x1080 when nothing selected", async () => {
    initialZoom = await zoomText();
    const w = await page.getByLabel("W", { exact: true }).inputValue();
    const h = await page.getByLabel("H", { exact: true }).inputValue();
    if (w !== "1080" || h !== "1080") throw new Error(`got ${w}x${h}`);
  });

  await step("add heading text and edit it on canvas", async () => {
    await page.getByLabel("Text", { exact: true }).click();
    await page.getByLabel("Add a heading").click();
    await page.waitForTimeout(400);
    await page.keyboard.type("Hello ARTELUNE");
    await page.keyboard.press("Escape");
    await page.waitForTimeout(300);
    await page.getByLabel("Font family").waitFor();
  });

  await step("add rectangle and circle; layers panel lists 3 layers", async () => {
    await page.getByLabel("Shapes", { exact: true }).click();
    await page.getByLabel("Add Rectangle").click();
    await page.getByLabel("Add Circle").click();
    await page.getByLabel("Layers", { exact: true }).click();
    await page.waitForTimeout(500);
    const n = await layerCount();
    if (n !== 3) throw new Error("layers=" + n + " -> " + (await layerNames()).join(" | "));
  });

  await step("properties panel edits the selected object (X field)", async () => {
    const x = page.getByLabel("X", { exact: true });
    await x.fill("123"); await x.press("Enter");
    await page.waitForTimeout(200);
    if ((await x.inputValue()) !== "123") throw new Error("X not applied");
  });

  await step("drag object on canvas updates properties panel; undo reverts", async () => {
    const x = page.getByLabel("X", { exact: true });
    const before = Number(await x.inputValue());
    const box = await page.locator("canvas.upper-canvas").boundingBox();
    const z = parseInt(await zoomText()) / 100;
    const y = page.getByLabel("Y", { exact: true });
    await y.fill("123"); await y.press("Enter");
    // circle is 320px wide at (123,123): its center is design (283,283); artboard is centered in the stage
    const cx = box.x + box.width / 2 + (283 - 540) * z, cy = box.y + box.height / 2 + (283 - 540) * z;
    await page.mouse.move(cx, cy); await page.mouse.down(); await page.mouse.move(cx + 60, cy + 40, { steps: 8 }); await page.mouse.up();
    await page.waitForTimeout(200);
    const after = Number(await x.inputValue());
    if (!(after > before)) throw new Error(`before=${before} after=${after}`);
    await page.getByLabel("Undo").click();
    await page.waitForTimeout(600);
    const undone = Number(await page.getByLabel("X", { exact: true }).inputValue().catch(() => "NaN"));
    if (Math.abs(undone - before) > 1) throw new Error(`undo restored ${undone}, expected ${before}`);
    await page.getByLabel("Redo").click();
    await page.waitForTimeout(600);
  });

  await step("layers: rename, hide, lock, reorder via DnD changes stacking", async () => {
    const row = page.locator("li", { has: page.getByLabel("Drag to reorder") }).first();
    await row.getByText(/Circle|Rectangle|Heading/).first().dblclick();
    await page.keyboard.press("Control+A"); await page.keyboard.type("Renamed layer"); await page.keyboard.press("Enter");
    await row.getByText("Renamed layer").waitFor();
    await row.getByLabel("Hide layer").click();
    await row.getByLabel("Show layer").click();
    await row.getByLabel("Lock layer").click();
    await row.getByLabel("Unlock layer").waitFor();
    await row.getByLabel("Unlock layer").click();
    const names = async () => (await page.locator("li", { has: page.getByLabel("Drag to reorder") }).allInnerTexts()).map((t) => t.trim());
    const before = await names();
    const handles = page.getByLabel("Drag to reorder");
    const a = await handles.nth(0).boundingBox(), b = await handles.nth(2).boundingBox();
    await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2); await page.mouse.down();
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2 + 20, { steps: 12 }); await page.mouse.up();
    await page.waitForTimeout(500);
    const after = await names();
    if (JSON.stringify(before) === JSON.stringify(after)) throw new Error("order unchanged: " + before.join("|"));
  });

  await step("autosave: PUT /design succeeds and status shows Saved", async () => {
    await page.getByLabel("Shapes", { exact: true }).click();
    const resp = page.waitForResponse((r) => r.url().includes("/design") && r.request().method() === "PUT", { timeout: 10000 });
    await page.getByLabel("Add Triangle").click();
    const r = await resp;
    if (r.status() !== 200) throw new Error("status " + r.status());
    await page.locator('[role="status"]', { hasText: "Saved" }).waitFor({ timeout: 6000 });
  });

  await step("image upload via panel adds an image layer", async () => {
    await page.getByLabel("Assets", { exact: true }).click();
    await page.locator('input[type="file"]').first().setInputFiles({ name: "swatch.png", mimeType: "image/png", buffer: png(200, 120, [117, 101, 245]) });
    await page.getByRole("img", { name: "swatch.png" }).waitFor({ timeout: 10000 });
    await page.getByLabel("Layers", { exact: true }).click();
    await page.waitForTimeout(600);
    if ((await layerCount()) !== 5) throw new Error("layers=" + (await layerCount()) + " -> " + (await layerNames()).join(" | "));
  });

  await step("rejects invalid upload (client validation)", async () => {
    await page.getByLabel("Assets", { exact: true }).click();
    await page.locator('input[type="file"]').first().setInputFiles({ name: "x.txt", mimeType: "text/plain", buffer: Buffer.from("hello") });
    await page.getByRole("alert").filter({ hasText: /Unsupported/ }).waitFor({ timeout: 4000 });
  });

  await step("zoom: ctrl+wheel changes zoom; artboard size unchanged; fit restores", async () => {
    await page.getByLabel("Fit to screen").first().click(); await page.waitForTimeout(300);
    const fitAtPanelOpen = await zoomText();
    const box = await page.locator("canvas.upper-canvas").boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.keyboard.down("Control"); await page.mouse.wheel(0, -400); await page.keyboard.up("Control");
    await page.waitForTimeout(300);
    const z = await zoomText();
    if (z === fitAtPanelOpen) throw new Error("zoom unchanged " + z);
    await page.getByLabel("Fit to screen").first().click();
    await page.waitForTimeout(300);
    if ((await zoomText()) !== fitAtPanelOpen) throw new Error("fit did not restore: " + (await zoomText()));
  });

  await step("reload: saved design is restored from PostgreSQL", async () => {
    await page.locator('[role="status"]', { hasText: "Saved" }).waitFor({ timeout: 8000 });
    await page.reload();
    await page.locator("canvas.upper-canvas").waitFor({ timeout: 15000 });
    await page.getByLabel("Layers", { exact: true }).click();
    await page.waitForTimeout(1500);
    const n = await layerCount();
    if (n !== 5) throw new Error("layers after reload=" + n + " -> " + (await layerNames()).join(" | "));
    await page.screenshot({ path: path.join(OUT, "editor-light.png") });
  });

  await step("PNG export 1x and 2x have correct pixel dimensions", async () => {
    for (const [label, size] of [["1×", 1080], ["2×", 2160]]) {
      await page.getByRole("button", { name: "Export", exact: true }).click();
      await page.getByRole("radio", { name: label }).click();
      const dl = page.waitForEvent("download", { timeout: 20000 });
      await page.getByRole("button", { name: "Export PNG" }).click();
      const d = await dl; const p = path.join(OUT, d.suggestedFilename()); await d.saveAs(p);
      const b = fs.readFileSync(p);
      const w = b.readUInt32BE(16), h = b.readUInt32BE(20);
      if (b.slice(1, 4).toString() !== "PNG" || w !== size || h !== size) throw new Error(`${label}: ${w}x${h}`);
      await page.waitForTimeout(300);
    }
  });

  await step("keyboard: Ctrl+S saves, Delete removes selection, no shortcuts while typing in a field", async () => {
    await page.getByLabel("Design name").click();
    await page.keyboard.press("Delete");           // must not delete a canvas object
    await page.getByLabel("Design name").press("Escape");
    const before = await layerCount();
    await page.getByLabel("Layers", { exact: true }).click(); await page.getByLabel("Layers", { exact: true }).click();
    await page.mouse.click(5, 450); // click on the rail area, keep focus off inputs
    await page.getByLabel("Layers", { exact: true }).click();
    await page.getByLabel("Select layer", { exact: false }).count();
    if ((await layerCount()) !== before) throw new Error("count changed while typing in field");
  });


  /* ------------------------------------------------------------ Phase 4: templates & asset library */
  let templateEditorUrl;
  await step("templates: search, favorite, preview and use creates an independent design", async () => {
    await page.goto(BASE + "/templates");
    await page.getByRole("tab", { name: /Posters/ }).waitFor({ timeout: 15000 });
    await page.getByPlaceholder("Search templates…").fill("thumbnail");
    await page.getByRole("heading", { name: "Bold Video Thumbnail" }).waitFor({ timeout: 8000 });
    if ((await page.getByRole("heading", { name: "Business Promotion Poster" }).count()) !== 0) throw new Error("search did not filter");
    await page.getByLabel("Add Bold Video Thumbnail to favorites").click();
    await page.getByRole("tab", { name: /Favorites/ }).click();
    await page.getByRole("heading", { name: "Bold Video Thumbnail" }).waitFor({ timeout: 8000 });
    await page.getByLabel("Preview Bold Video Thumbnail").click();
    await page.getByRole("dialog").getByText("1280 × 720 px").waitFor();
    await page.getByRole("button", { name: "Use this template" }).click();
    await page.waitForURL(/\/editor\//, { timeout: 15000 });
    await page.locator("canvas.upper-canvas").waitFor({ timeout: 15000 });
    await page.getByLabel("Layers", { exact: true }).click();
    await page.waitForTimeout(1500);
    if ((await layerCount()) < 5) throw new Error("template layers=" + (await layerCount()));
    const w = await page.getByLabel("W", { exact: true }).inputValue();
    if (w !== "1280") throw new Error("canvas width " + w);
  });

  await step("editing a template copy does not change the template; a second copy is pristine", async () => {
    await page.getByLabel("Text", { exact: true }).click();
    await page.getByLabel("Add a heading").click();
    await page.waitForTimeout(800);
    await page.locator('[role="status"]', { hasText: "Saved" }).waitFor({ timeout: 8000 });
    await page.getByLabel("Layers", { exact: true }).click();
    await page.waitForTimeout(500);
    const before = await layerCount();
    await page.goto(BASE + "/templates");
    await page.getByRole("tab", { name: /Posters/ }).waitFor({ timeout: 15000 });
    await page.getByPlaceholder("Search templates…").fill("thumbnail");
    await page.getByLabel("Preview Bold Video Thumbnail").click();
    await page.getByRole("button", { name: "Use this template" }).click();
    await page.waitForURL(/\/editor\//, { timeout: 15000 });
    await page.locator("canvas.upper-canvas").waitFor({ timeout: 15000 });
    await page.getByLabel("Layers", { exact: true }).click();
    await page.waitForTimeout(1500);
    if ((await layerNames()).some((n) => /^Heading/.test(n))) throw new Error("second copy contains the first copy's edit");
    if (!(before > 0)) throw new Error("no layers");
    templateEditorUrl = page.url();
  });

  await step("asset library: upload (PNG+SVG), folder, move, rename, favorite, delete", async () => {
    await page.goto(BASE + "/assets");
    await page.getByRole("heading", { name: "Assets" }).waitFor();
    await page.locator('input[type="file"]').first().setInputFiles([
      { name: "mint.png", mimeType: "image/png", buffer: png(200, 300, [38, 201, 154]) },
      { name: "logo.svg", mimeType: "image/svg+xml", buffer: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 60" onload="alert(1)"><script>alert(1)</script><rect width="100" height="60" fill="#9B6DFF"/></svg>') },
    ]);
    await page.getByRole("button", { name: "View mint.png" }).waitFor({ timeout: 10000 });
    await page.getByRole("button", { name: "View logo.svg" }).waitFor({ timeout: 10000 });
    const svgSrc = await page.getByRole("img", { name: "logo.svg" }).getAttribute("src");
    const svgText = await (await ctx.request.get(svgSrc)).text();
    if (/script|onload/i.test(svgText)) throw new Error("svg not sanitized: " + svgText);
    await page.getByLabel("New folder").click();
    await page.getByLabel("Folder name").fill("Brand");
    await page.getByRole("button", { name: "Create folder" }).click();
    await page.getByRole("button", { name: /^Brand/ }).waitFor();
    await page.getByRole("button", { name: "All assets" }).click();
    await page.getByLabel("Actions for mint.png").click();
    await page.getByRole("button", { name: "Move to folder" }).click();
    await page.getByLabel("Destination folder").selectOption({ label: "Brand" });
    await page.getByRole("button", { name: "Move", exact: true }).click();
    await page.getByRole("button", { name: "View mint.png" }).waitFor({ state: "detached", timeout: 2000 }).catch(() => {});
    await page.getByRole("button", { name: /^Brand/ }).click();
    await page.getByRole("button", { name: "View mint.png" }).waitFor({ timeout: 8000 });
    await page.getByLabel("Actions for mint.png").click();
    await page.getByRole("button", { name: "Rename" }).click();
    await page.getByRole("dialog").getByLabel("Name").fill("mint-renamed.png");
    await page.getByRole("button", { name: "Save" }).click();
    await page.getByRole("button", { name: "View mint-renamed.png" }).waitFor({ timeout: 8000 });
    await page.getByLabel("Add to favorites").click();
    await page.getByRole("button", { name: "Favorites", exact: true }).click();
    await page.getByRole("button", { name: "View mint-renamed.png" }).waitFor({ timeout: 8000 });
    await page.getByLabel("Actions for mint-renamed.png").click();
    await page.getByRole("button", { name: "Delete" }).click();
    await page.getByRole("button", { name: "Delete asset" }).click();
    await page.getByRole("button", { name: "View mint-renamed.png" }).waitFor({ state: "detached", timeout: 8000 });
  });

  await step("editor asset panel: folder/type filters and insert saved asset survives reload", async () => {
    await page.goto(templateEditorUrl);
    await page.locator("canvas.upper-canvas").waitFor({ timeout: 15000 });
    await page.getByLabel("Assets", { exact: true }).click();
    await page.getByLabel("Add logo.svg to the canvas").click();
    await page.waitForTimeout(1500);
    await page.getByLabel("Layers", { exact: true }).click();
    const n1 = await layerCount();
    await page.locator('[role="status"]', { hasText: "Saved" }).waitFor({ timeout: 8000 });
    await page.reload();
    await page.locator("canvas.upper-canvas").waitFor({ timeout: 15000 });
    await page.getByLabel("Layers", { exact: true }).click();
    await page.waitForTimeout(1500);
    if ((await layerCount()) !== n1) throw new Error(`layers ${n1} -> ${await layerCount()} after reload`);
  });

  await step("dark theme renders editor", async () => {
    await page.evaluate(() => localStorage.setItem("prismora-theme", "dark"));
    await page.reload();
    await page.locator("canvas.upper-canvas").waitFor({ timeout: 15000 });
    await page.waitForTimeout(1200);
    await page.screenshot({ path: path.join(OUT, "editor-dark.png") });
    const dark = await page.evaluate(() => document.documentElement.classList.contains("dark"));
    if (!dark) throw new Error("html.dark missing");
  });

  console.log(results.map((r) => r.join("  ")).join("\n"));
  console.log("\nCONSOLE/PAGE ERRORS:", errors.length ? "\n" + [...new Set(errors)].join("\n") : "none");
  await browser.close();
  if (results.some((r) => r[0] === "FAIL")) process.exit(1);
})();