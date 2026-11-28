# Learnify BD

A responsive Bengali-first course discovery and affiliate directory.

## Website files
- `index.html` — public course directory, search, category filters and sorting.
- `courses.json` — course catalogue. Keep your course entries here.
- `admin.html` — protected analytics dashboard (open at `/admin.html`).
- `worker.js` — Cloudflare Worker API for affiliate redirects, click tracking and admin authentication.
- `schema.sql` — D1 database schema for click events.
- `wrangler.jsonc` — Cloudflare Worker + static asset configuration.

## Add courses later
Add course records to `courses.json`. Use a stable unique `id` for every course; do not change it after publishing because analytics are grouped by this ID.

Example structure (replace all example values with verified information):

```json
[
  {
    "id": "example-course-001",
    "title": "Example course title",
    "category": "Academic",
    "description": "A short, accurate course description.",
    "price": "৳১,৫০০",
    "emoji": "📘",
    "imageUrl": "",
    "badge": "FEATURED",
    "tags": ["beginner", "academic"],
    "featured": true,
    "isNew": false,
    "createdAt": "2026-11-28",
    "affiliateUrl": "https://example.com/your-approved-affiliate-link",
    "promoCode": ""
  }
]
```

Supported optional fields include `price`, `emoji`, `imageUrl`, `badge`, `tags`, `featured`, `isNew`, `createdAt`, and `promoCode`. Only publish verified course details, approved affiliate URLs and valid promo codes. Do not publish invented click counts or popularity values. Popularity in the Admin Panel is based on recorded Enroll clicks.

## Cloudflare setup required before analytics is live

The source code is prepared, but the live analytics service requires one-time Cloudflare configuration:

1. Deploy this repository as a Cloudflare Worker using the committed `wrangler.jsonc` (Worker name: `learnify-bd`).
2. Create a Cloudflare D1 database for Learnify BD.
3. Run `schema.sql` against that database.
4. Add a D1 binding named `DB` to the Worker and put its real database ID in `wrangler.jsonc` under `d1_databases` before the next Git-based deployment.
5. Add an encrypted Worker Secret named `ADMIN_KEY`. Never put the Admin Key in this repository or in browser code.
6. Deploy and verify `/api/health`, `/admin.html`, login, a test Enroll click and the resulting statistics.

Until D1 and `ADMIN_KEY` are configured, the public site can still redirect visitors to valid affiliate URLs, but Admin login/statistics will not be operational.

## Analytics and privacy
- A click is recorded when a visitor follows a course Enroll link through `/api/go/{course-id}`.
- Page views are not counted.
- The click table stores course ID, course title and timestamp; it does not store raw IP addresses.
- The dashboard reports the last hour, last 24 hours, today in Asia/Dhaka, lifetime totals, course totals and recent click times.
- Affiliate redirects are preserved even if analytics temporarily fails.

## Affiliate disclosure
Learnify BD is an independent course discovery site and is not the official website of any course provider. Some links may be affiliate links. Verify current prices, discounts and terms on the provider's website before purchase.
