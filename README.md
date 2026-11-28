# Learnify BD

A responsive Bengali-first course discovery and affiliate directory with a premium dark visual theme.

## Current website
- `index.html` — responsive home page, course discovery, search, category filters, sorting, FAQ, About, Contact placeholder, and affiliate disclosure.
- `courses.json` — course catalogue data.

## Add or edit courses
Edit `courses.json`. Each course can include:

| Field | Purpose |
|---|---|
| `title` | Course title |
| `category` | Category name used by category filters |
| `description` | Short course summary |
| `price` | Verified display price (optional) |
| `emoji` | Visual marker when no image is supplied |
| `imageUrl` | Course thumbnail URL (optional) |
| `badge` | Optional card label |
| `tags` | Search keywords |
| `featured` | Set `true` to prioritize in Featured sorting |
| `isNew` | Optional new-course label |
| `createdAt` | ISO date string used by newest-first sorting |
| `popularity` | Optional manually curated popularity score |
| `clicks` | Reserved for real click analytics integration |
| `affiliateUrl` | Approved affiliate tracking URL |

Example:

```json
[
  {
    "title": "Example course",
    "category": "Design",
    "description": "A short verified course description.",
    "price": "৳১,৫০০",
    "emoji": "🎨",
    "badge": "FEATURED",
    "featured": true,
    "isNew": false,
    "tags": ["design", "beginner"],
    "affiliateUrl": "https://example.com/approved-affiliate-link"
  }
]
```

Only publish verified course details and valid affiliate URLs. Do not imply Learnify BD is the official Ten Minute School website. Keep the affiliate disclosure visible. Do not add invented click counts or popularity claims.

## Cloudflare Pages deployment
This is a plain static HTML website and does not require a framework build step:
- Production branch: `main`
- Build command: leave blank
- Build output directory: `.` (the repository root; use `.` if the dashboard requires a value)
- Root directory: leave blank unless the website is moved into a subfolder

When connected through Git integration, pushes to the production branch should trigger a new deployment.

## Planned backend (not implemented yet)
- Cloudflare Pages Functions for click tracking and protected admin APIs
- Cloudflare D1 for click records and dashboard statistics
- Cloudflare encrypted Secret for the Admin Key
- Admin dashboard with 1-hour, 24-hour, today, and lifetime click totals; course-wise clicks; popular courses; and recent click timestamps

The admin panel and click tracking must not be considered active until the backend, D1 binding, and secret are configured and tested.
