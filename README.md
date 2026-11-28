# Learnify BD

A responsive Bengali-first course discovery and affiliate directory.

## Files
- `index.html` — website interface and client-side search/filtering
- `courses.json` — course catalogue data

## Add or edit courses
Edit `courses.json`. Each course supports:
- `title`: course title
- `category`: category name (used for filters)
- `description`: short summary
- `price`: verified display price (optional)
- `emoji`: simple visual marker
- `badge`: optional label
- `tags`: searchable keywords
- `affiliateUrl`: your approved affiliate tracking URL

Only publish verified course details and valid affiliate URLs. Do not imply Learnify BD is the official Ten Minute School website. Keep the affiliate disclosure visible.

## Deploy
Connect this public repository to Cloudflare Pages. Use the Git integration, select the `main` branch, set the build command to none, and set the output directory to `/`.
