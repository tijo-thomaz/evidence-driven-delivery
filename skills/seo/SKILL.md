---
name: seo
description: Search optimisation for EDD, with a focus on ranking for a person's or product's own name. Audits a live or local site, fixes what the site controls, lists what only the owner can do, and records evidence. Use when the user says "SEO", "rank for my name", "show up on Google", "site is not indexed", or before releasing any public website.
---

# Name search optimisation

Goal: a search for the name or the handle shows the owner's site on page one.

**Say this first:** nobody can guarantee a Google position. A unique handle is usually winnable once the site is
indexed. A common personal name competes with every other person who has it, and with LinkedIn. Report positions
only from Search Console, or from a search the owner ran themselves. Never report a rank you did not observe.

`<seo>` below is this skill's folder. The script needs Node 20 or later and has no dependencies.

## Steps
1. **Baseline.** Run the check on the live site and keep its output:
   `node <seo>/scripts/name-search.mjs https://example.com --name "Full Name" --handle fullname --also https://www.example.com`
   Pass every other address that serves the site (`www`, the hosting provider's own domain) with `--also`.
2. **Spec.** Write the fixes as criteria in a draft spec (the `spec` skill). No code before it is published.
3. **Fix what the site controls,** in this order:
   | Order | Item | Why |
   |---|------|-----|
   | 1 | The page can be indexed, and is in the sitemap | Without this nothing else counts |
   | 2 | One address: every other host answers 301 or 308 to it, and the canonical agrees | Duplicates split the signals |
   | 3 | `<title>` starts with the name, and the name is in the description and in visible text | Google builds the result from these |
   | 4 | `WebSite` JSON-LD on the home page: `name`, `url`, `alternateName` with the handle and the domain | Google's documented input for the site name |
   | 5 | `ProfilePage` JSON-LD whose `mainEntity` is a `Person`: `name`, `alternateName`, `jobTitle`, `image`, `sameAs` | Ties the site, the person and their profiles together |
   | 6 | Real pages about the person's work, linked from the home page | More pages that answer the name query |
   | 7 | Core Web Vitals in the "good" range, server-rendered text | Keeps the page crawlable and usable |
4. **Hand the owner their list.** Only they can do these, and they matter most for a common name:
   - Verify the domain in Google Search Console, submit the sitemap, and request indexing of the home page. Do the same in Bing Webmaster Tools.
   - Link to the site from the LinkedIn "Website" field, the GitHub profile and the website field of each public repository. Use the same name and photo everywhere.
   - Ask for the link wherever they are already named: talks, employers, communities, articles.
5. **Measure.** Export the Search Console query report for the name and the handle 2, 4 and 8 weeks after release.
   Record impressions, clicks and average position in `edd-docs/operations/seo.md`.

## Do not
- Buy links, exchange links in bulk, hide text, repeat the name unnaturally, or make thin pages for keywords. Google's spam policies penalise all of these.
- Put facts in structured data that the page does not show, or add contact details the owner keeps private.
- Mark a manual item as passed. The script prints it as BLOCKED until there is evidence.

## Sources
- https://developers.google.com/search/docs/appearance/site-names
- https://developers.google.com/search/docs/appearance/structured-data/profile-page
- https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls
- https://developers.google.com/search/docs/essentials/spam-policies
