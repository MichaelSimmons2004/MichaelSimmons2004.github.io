#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
const read = (rel) => fs.readFileSync(path.join(root, rel), "utf8");

let passed = 0;
let failed = 0;

function check(name, condition, detail = "") {
  if (condition) {
    passed += 1;
    console.log(`PASS: ${name}${detail ? ` (${detail})` : ""}`);
  } else {
    failed += 1;
    console.error(`FAIL: ${name}${detail ? ` — ${detail}` : ""}`);
  }
}

function stripComments(html) {
  return html.replace(/<!--[\s\S]*?-->/g, "");
}

function relativeLuminance(hex) {
  const [r, g, b] = hex
    .replace("#", "")
    .match(/.{2}/g)
    .map((x) => parseInt(x, 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(a, b) {
  const l1 = relativeLuminance(a);
  const l2 = relativeLuminance(b);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

// 1. resume.pdf check
const resumePath = path.join(root, "resume.pdf");
const resumeExists = fs.existsSync(resumePath);
const resumeStat = resumeExists ? fs.statSync(resumePath) : null;
const resumeMagic = resumeExists
  ? fs.readFileSync(resumePath).subarray(0, 5).toString("ascii")
  : "";
check(
  "resume.pdf exists, is non-empty, and starts with %PDF-",
  Boolean(resumeStat && resumeStat.size > 0 && resumeMagic === "%PDF-"),
  resumeStat ? `${resumeStat.size} bytes` : "missing"
);

const rawHtml = read("index.html");
const html = stripComments(rawHtml);
const css = read("styles.css");
const js = read("script.js");

// 2. Semantic landmarks, heading hierarchy, skip link
const h1Count = (html.match(/<h1\b[^>]*>/gi) || []).length;
check("Exactly one <h1>", h1Count === 1, `found ${h1Count}`);

const siteHeaderCount = (html.match(/<header\b[^>]*class="[^"]*\bsite-header\b[^"]*"[^>]*>/gi) || []).length;
check("Site <header> landmark present", siteHeaderCount === 1, `found ${siteHeaderCount}`);

const mainMatches = html.match(/<main\b[^>]*>/gi) || [];
check(
  "Exactly one <main id=\"main\" tabindex=\"-1\">",
  mainMatches.length === 1 && /id="main"/.test(mainMatches[0]) && /tabindex="-1"/.test(mainMatches[0]),
  mainMatches.join(", ") || "none"
);

const footerCount = (html.match(/<footer\b[^>]*>/gi) || []).length;
check("Exactly one <footer> landmark", footerCount === 1, `found ${footerCount}`);

const hasNavLabel = /<nav\b[^>]*aria-label="[^"]+"/i.test(html);
check("<nav> has accessible aria-label", hasNavLabel);

const hasSkipLink = /<a\b[^>]*class="[^"]*\bskip-link\b[^"]*"[^>]*href="#main"[^>]*>/i.test(html);
check("Skip link points to #main", hasSkipLink);

// 3. Zero-CDN & zero third-party tracker/ad scripts
const bannedPatterns = [
  { label: "fonts.googleapis.com", re: /fonts\.googleapis\.com/i },
  { label: "fonts.gstatic.com", re: /fonts\.gstatic\.com/i },
  { label: "googletagmanager / gtag / google-analytics", re: /googletagmanager|google-analytics|\bgtag\s*\(/i },
  { label: "third-party ad/analytics trackers", re: /doubleclick|connect\.facebook\.net|\bfbq\s*\(|hotjar|plausible\.io|clarity\.ms|cdn\.segment\.com|mixpanel/i },
  { label: "external <script src>", re: /<script\b[^>]*\bsrc="https?:\/\//i },
  { label: "external stylesheet <link>", re: /<link\b[^>]*rel="stylesheet"[^>]*href="https?:\/\//i },
];
for (const { label, re } of bannedPatterns) {
  check(`No ${label} in index.html/styles.css/script.js`, !re.test(html) && !re.test(css) && !re.test(js));
}

// 4. Local href/src links & #anchor links
const idSet = new Set();
for (const m of html.matchAll(/\bid="([^"]+)"/gi)) {
  idSet.add(m[1]);
}

const brokenLinks = [];
const brokenAnchors = [];
let localLinkCount = 0;
let anchorCount = 0;

for (const m of html.matchAll(/\b(?:href|src)="([^"]+)"/gi)) {
  const target = m[1].trim();
  if (/^(https?:|mailto:|tel:|data:)/i.test(target)) continue;
  if (target.startsWith("#")) {
    anchorCount += 1;
    const anchor = target.slice(1);
    if (!anchor || !idSet.has(anchor)) brokenAnchors.push(target);
    continue;
  }
  const cleanRel = target.split(/[?#]/)[0];
  if (!cleanRel) continue;
  localLinkCount += 1;
  const resolved = path.resolve(root, cleanRel);
  if (!resolved.startsWith(root) || !fs.existsSync(resolved)) {
    brokenLinks.push(target);
  }
}

check(
  "Zero broken local href/src links",
  brokenLinks.length === 0,
  brokenLinks.length ? brokenLinks.join(", ") : `${localLinkCount} checked`
);
check(
  "Zero broken #anchor links",
  brokenAnchors.length === 0,
  brokenAnchors.length ? brokenAnchors.join(", ") : `${anchorCount} checked`
);

// 5. Filter buttons & data-cat matching
const filterButtons = [...html.matchAll(/<button\b[^>]*\bdata-filter="([^"]+)"[^>]*>/gi)].map((m) => m[1]);
const nonAllFilters = filterButtons.filter((f) => f !== "all");
const projectCats = [...html.matchAll(/<article\b[^>]*\bdata-cat="([^"]+)"[^>]*>/gi)].map((m) =>
  m[1].trim().split(/\s+/)
);

check("Filter buttons include 'all' and categories", filterButtons.includes("all") && nonAllFilters.length > 0, filterButtons.join(", "));
check("At least one project card has data-cat", projectCats.length > 0, `${projectCats.length} projects`);

const unknownCats = new Set();
for (const cats of projectCats) {
  for (const cat of cats) {
    if (!nonAllFilters.includes(cat)) unknownCats.add(cat);
  }
}
check(
  "Every project data-cat matches a filter button",
  unknownCats.size === 0,
  unknownCats.size ? [...unknownCats].join(", ") : "all match"
);

const emptyFilters = [];
for (const filter of filterButtons) {
  const count =
    filter === "all"
      ? projectCats.length
      : projectCats.filter((cats) => cats.includes(filter)).length;
  if (count < 1) emptyFilters.push(filter);
}
check(
  "Every filter returns >= 1 project",
  emptyFilters.length === 0,
  emptyFilters.length ? `empty: ${emptyFilters.join(", ")}` : `${projectCats.length} total projects`
);

// 6. Accessibility & CSS/JS hygiene checks
check("styles.css includes prefers-reduced-motion", /@media\s*\(\s*prefers-reduced-motion\s*:\s*reduce\s*\)/i.test(css));
check("styles.css includes :focus-visible", /:focus-visible\b/.test(css));
check(
  "Filtered-out grid cards stay hidden (grid layout rule must skip [hidden])",
  !/\.project-grid \.project\s*\{[^}]*display:/.test(css) && /\.project\[hidden\]\s*\{\s*display:\s*none/.test(css)
);
check("styles.css includes @media print", /@media\s+print\b/.test(css));
check("No innerHTML/outerHTML/document.write in script.js", !/\b(innerHTML|outerHTML|document\.write)\b/.test(js));
check("Live region (aria-live=\"polite\") present", /aria-live="polite"/i.test(html));
check("Stale 'December 2026' availability removed", !/Available\s+December\s+2026|beginning\s+December\s+2026|Expected\s+December\s+2026/i.test(html));

// 7. WCAG contrast spot-check from :root tokens in styles.css
const tokenMap = {};
const rootBlock = css.match(/:root\s*\{([\s\S]*?)\}/);
if (rootBlock) {
  for (const m of rootBlock[1].matchAll(/--([a-z0-9-]+)\s*:\s*(#[0-9a-fA-F]{6})\b/g)) {
    tokenMap[m[1]] = m[2];
  }
}
const textPairs = [
  ["ink", "bg", 4.5],
  ["ink", "surface", 4.5],
  ["ink-2", "bg", 4.5],
  ["ink-2", "surface", 4.5],
  ["muted", "bg", 4.5],
  ["muted", "surface", 4.5],
  ["muted", "surface-2", 4.5],
  ["accent", "bg", 4.5],
  ["accent", "surface", 4.5],
  ["control-border", "bg", 3.0],
  ["control-border", "surface", 3.0],
  ["control-border", "surface-2", 3.0],
];
const failingContrast = [];
for (const [fg, bg, min] of textPairs) {
  if (!tokenMap[fg] || !tokenMap[bg]) {
    failingContrast.push(`missing token ${fg}/${bg}`);
    continue;
  }
  const ratio = contrastRatio(tokenMap[fg], tokenMap[bg]);
  if (ratio < min) failingContrast.push(`${fg}/${bg}=${ratio.toFixed(2)}<${min}`);
}
check(
  "WCAG 2.2 AA contrast thresholds met for :root tokens",
  failingContrast.length === 0,
  failingContrast.length ? failingContrast.join(", ") : `${textPairs.length} pairs checked`
);

// 8. Cloudflare Pages _headers, robots.txt, and llms.txt checks
const headersExists = fs.existsSync(path.join(root, "_headers"));
const headersText = headersExists ? read("_headers") : "";
check("_headers exists", headersExists);
check(
  "_headers contains strict security headers",
  headersExists &&
    /Content-Security-Policy:/i.test(headersText) &&
    /frame-ancestors\s+'none'/i.test(headersText) &&
    /object-src\s+'none'/i.test(headersText) &&
    !/unsafe-eval/i.test(headersText) &&
    /X-Content-Type-Options:\s*nosniff/i.test(headersText) &&
    /Strict-Transport-Security:\s*max-age=31536000;\s*includeSubDomains/i.test(headersText) &&
    /Referrer-Policy:\s*strict-origin-when-cross-origin/i.test(headersText) &&
    /Permissions-Policy:/i.test(headersText) &&
    /X-Frame-Options:\s*DENY/i.test(headersText)
);

const robotsExists = fs.existsSync(path.join(root, "robots.txt"));
const robotsText = robotsExists ? read("robots.txt") : "";
check("robots.txt exists", robotsExists);
check(
  "robots.txt allows crawling, sets Content-Signal, and links sitemap.xml",
  robotsExists &&
    /User-agent:\s*\*/i.test(robotsText) &&
    /Allow:\s*\//i.test(robotsText) &&
    /Content-Signal:\s*search=yes,\s*ai-input=yes,\s*ai-train=no/i.test(robotsText) &&
    /Sitemap:\s*https:\/\/michaelsimmons2004\.github\.io\/sitemap\.xml/i.test(robotsText)
);

const sitemapExists = fs.existsSync(path.join(root, "sitemap.xml"));
const sitemapText = sitemapExists ? read("sitemap.xml") : "";
check(
  "sitemap.xml exists and lists the live site URL",
  sitemapExists &&
    /<urlset\b/i.test(sitemapText) &&
    /<loc>https:\/\/michaelsimmons2004\.github\.io\/<\/loc>/i.test(sitemapText)
);

check(
  "ColdSnap card links to ShipGate, not the offline ColdSnap Hub",
  !html.includes("coldsnap-hub.coldsnap-studio.workers.dev") &&
    html.includes('href="https://shipgate.coldsnap-studio.workers.dev"')
);

const llmsExists = fs.existsSync(path.join(root, "llms.txt"));
const llmsText = llmsExists ? read("llms.txt") : "";
check("llms.txt exists", llmsExists);
check(
  "llms.txt has H1 title, summary blockquote, and markdown links",
  llmsExists &&
    /^#\s+Michael Simmons/m.test(llmsText) &&
    /^>\s+\S+/m.test(llmsText) &&
    /\[[^\]]+\]\(https?:\/\/[^)]+\)/.test(llmsText)
);

// 9. Non-empty filter counts sanity print
console.log("\nFilter counts:");
for (const filter of filterButtons) {
  const count =
    filter === "all"
      ? projectCats.length
      : projectCats.filter((cats) => cats.includes(filter)).length;
  console.log(`  - ${filter}: ${count}`);
}

console.log(`\nSummary: ${passed} passed, ${failed} failed`);
process.exit(failed > 0 ? 1 : 0);
