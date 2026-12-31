# Michael Simmons — Portfolio

Personal portfolio site: projects, skills, and contact info.

**Live:** https://michaelsimmons2004.github.io

Plain HTML, CSS, and JavaScript — no framework or build step. Hosted on GitHub Pages, which redeploys automatically on every push to `main`.

## Files

| File | What it is |
| --- | --- |
| `index.html` | All the page content (edit this to change text, projects, links) |
| `styles.css` | Colors, fonts, layout. The site is dark-only; all colors are at the top under `:root` |
| `script.js` | Mobile menu, project filters, copy-email button, scroll fade-in |
| `favicon.svg` | Browser tab icon |
| `resume.pdf` | Published PDF résumé linked from the hero CTA |
| `robots.txt` | Crawler policy, `Content-Signal`, and `Sitemap:` reference |
| `sitemap.xml` | XML sitemap for `https://michaelsimmons2004.github.io/` |
| `verify.mjs` | Zero-dependency static verification script (`node verify.mjs`) |

## Editing

- **Add a project:** in `index.html`, find the comment `Add another project`, copy the template block, and fill it in. Set `data-cat` to any of `security ai systems web` so the filter buttons pick it up.
- **Add a resume:** replace `resume.pdf` in this folder to update the published résumé linked from the hero.
- **Verify locally:** run `node verify.mjs` before committing to check landmarks, contrast, zero-CDN hygiene, links, filters, and accessibility basics.
- **Experience:** each job is an `<li class="job">` in the `timeline` list in `index.html`; copy one to add another.
- **Security+:** when you pass, change its status in the certifications list from `In progress · Expected April 2027` to `Earned 2027` and add `done` to its class.

## Preview locally

Open `index.html` in a browser, or run `python -m http.server` in this folder and visit http://localhost:8000.

## Publish changes

```bash
git add .
git commit -m "Update site"
git push
```

The live site updates about a minute later.

## Recent Changes & Status (2026-12)

- **Wave 1 (`4c8abc9`):** Updated availability to "Available now", M.S. completion to April 2027, Security+ to "In progress · Expected April 2027", linked `resume.pdf` from the hero CTA, added 4 new project cards, removed external Google Fonts (zero-CDN), and hardened WCAG 2.2 AA compliance.
- **Wave 2 follow-up (`cec44ed`):** Added Cloudflare Pages `_headers` (strict CSP & security headers), `robots.txt` with `Content-Signal`, `llms.txt`, and verification checks (`node verify.mjs` — `32/32` pass). Audited with ShipGate `--profile portfolio` (`99/100` — only 1 low advisory: `robots.txt` missing `Sitemap:` directive).
- **Wave 5 (2026-12-19):** Refreshed `resume.pdf` (M.S. expected `April 2027`, CompTIA Security+ `In progress · Expected April 2027`, 1 page), added `sitemap.xml` and `Sitemap:` directive in `robots.txt`, linked live ColdSnap Hub and ShipGate from the ColdSnap card, and expanded `verify.mjs` (`34/34` pass). ShipGate `--profile portfolio`: **`100/100` `[PASS]`** (`critical=0 high=0 medium=0 low=0 info=4 pass=22`).
- **Content refresh (2026-12-30):** Added the AACRAO job (replaces the Transcript Parser card), MapMaker Tabletop (replaces the old MapMaker card) and the OpenStack cloud project. Corrected M.S. and Security+ dates to May 2027, returned the MoE card to resume-safe facts, refreshed Waypoint figures, replaced `resume.pdf`, removed the offline ColdSnap Hub link, and fixed project filters that left most small cards visible.
