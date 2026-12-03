// Loads the live public pages in a desktop and an Android-sized browser and lists script errors,
// failed requests and HTTP errors. Only public pages, no sign-in, so the result can go in the log.
// Run by .github/workflows/maintenance-digest.yml; prints one SMOKE:<hex of json> line.
import { chromium } from "playwright";

const pages = [
  "https://lockspace-app.github.io/",
  "https://lockspace-app.github.io/feedback.html",
  "https://lockspace-app.github.io/keyholder.html",
  "https://lockspace-app.github.io/badge.html",
  "https://lockspace-app.github.io/privacy.html",
  "https://lockspace-app.github.io/terms.html",
  "https://lockspace-19edc.web.app/admin.html"
];
const devices = {
  desktop: {},
  android: { viewport: { width: 412, height: 915 }, isMobile: true, hasTouch: true, userAgent: "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36" }
};
const browser = await chromium.launch();
const results = [];
for (const [device, options] of Object.entries(devices)) {
  const context = await browser.newContext(options);
  for (const url of pages) {
    const page = await context.newPage();
    const problems = [];
    page.on("pageerror", error => problems.push(`pageerror: ${error.message.slice(0, 300)}`));
    page.on("console", message => { if (message.type() === "error") problems.push(`console: ${message.text().slice(0, 300)}`); });
    page.on("requestfailed", request => problems.push(`requestfailed: ${request.url().slice(0, 200)} ${request.failure()?.errorText || ""}`));
    page.on("response", response => { if (response.status() >= 400) problems.push(`http ${response.status()}: ${response.url().slice(0, 200)}`); });
    let status = 0;
    try { status = (await page.goto(url, { waitUntil: "networkidle", timeout: 30000 }))?.status() || 0; }
    catch (error) { problems.push(`goto: ${error.message.split("\n")[0]}`); }
    await page.waitForTimeout(1500);
    results.push({ device, url, status, problems: [...new Set(problems)] });
    await page.close();
  }
  await context.close();
}
await browser.close();
// Hex: GitHub masks each line of the service-account secret, including a lone "{", in the log.
console.log(`SMOKE:${Buffer.from(JSON.stringify(results)).toString("hex")}`);
