## Added

- Every page of the site arrives as finished HTML, built ahead of time for both themes, and shows whole before any script runs. Each page carries the styles it paints with, so on a mid-range phone on slow 4G its content appears in about 0.8 seconds instead of 3.3 to 5.7, and a component page answers clicks in 3 seconds instead of 3.9 (4.9 in Liquid Glass); on a desktop, pages are complete in about a tenth of a second instead of 0.4.
- A category page's previews start their code only when they come within a screen of view, so a phone no longer downloads and starts 35 previews at once.
- Back and Forward return to where you were on the page, and a tab left open across an update reloads once instead of breaking.
- Each page has its own title, description, canonical address and share image; the site has a sitemap.xml and robots.txt.
- An agent can read the catalog without installing anything: https://kiln.sidemaxx.ing/llms.txt and /catalog/<theme>/<slug>.md, as plain text.
- Addresses of renamed components lead to the new ones, in both themes.

## Fixed

- Liquid Glass pages no longer flash in Porcelain's look while they load.
- The site is served with a content security policy, HSTS and the other usual security headers, and hashed files are cached for a year.
