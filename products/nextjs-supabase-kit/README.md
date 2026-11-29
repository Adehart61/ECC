# Next.js + Supabase Claude Code Kit — Seller Guide

This folder holds a digital product sold on Gumroad in three tiers. It is not part of the ECC plugin.

| Tier | Price | Upload this | Cover / thumbnail |
|---|---|---|---|
| Starter | Free ($0+) | `upload/nextjs-supabase-claude-kit-starter.zip` | `listing/images/starter-cover.png`, `starter-thumb.png` |
| Full | $29 | `upload/nextjs-supabase-claude-kit-full.zip` | `listing/images/full-cover.png`, `full-thumb.png` |
| Pro | $79 | `upload/nextjs-supabase-claude-kit-pro.zip` | `listing/images/pro-cover.png`, `pro-thumb.png` |

All names, descriptions, and receipt messages are in `listing/gumroad-listings.md`.

## One-time setup (about 30 minutes)

1. **Download the files.** On GitHub, open this branch, then download `upload/` and `listing/` (or the whole branch as a ZIP from the green **Code** button).
2. **Create a Gumroad account** at gumroad.com. In **Settings → Payments**, add your payout method (bank account or PayPal) and complete identity verification.
3. **Create the three products** (**Products → New product → Digital product**). For each one:
   - Paste the name, price, summary, and description from `listing/gumroad-listings.md`
   - Upload the zip under **Content**
   - Upload the cover and thumbnail
   - Paste the receipt message under **Receipt**
   - Publish
4. **Finish the settings** using the checklist at the bottom of `listing/gumroad-listings.md`: discount code, upsells, tags, Discover.
5. **Replace `<STARTER_LINK>`** in `marketing/launch-posts.md` with the starter's Gumroad URL.

## Ongoing (about 1 hour a week, optional but recommended)

- Each week a scheduled task drafts new posts into `marketing/weekly/`. Post the ones you like.
- Check Gumroad's dashboard for sales and reviews. Answer customer emails if any arrive.

## Rebuilding the zips after edits

```bash
node products/nextjs-supabase-kit/build.js
```

Each tier is built from the folders below it: Full = `starter/` + `full/`, Pro = all three.

## Folder map

```text
starter/   free tier files (CLAUDE.md, 2 rules, 2 skills, INSTALL, LICENSE)
full/      added in Full (4 skills, 3 agents, 3 commands, hook)
pro/       added in Pro (4 skills, /ship-check)
upload/    built zips, ready for Gumroad
listing/   Gumroad copy + images
marketing/ launch posts, weekly drafts
build.js   builds upload/
```

## Honest expectations

Sales depend almost entirely on people seeing the free starter. With no posting, expect few or no sales. With regular posting in the communities listed in `marketing/launch-posts.md`, a niche developer kit like this might plausibly make tens to a few hundred dollars a month. Nothing here is guaranteed.
