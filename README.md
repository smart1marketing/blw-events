# Buckeye Lake Winery — events feed

Public data feed for the events listing on buckeyelakewinery.com.

- **`events.json`** — the events themselves. Edited from the Marketing Hot
  Sheet dashboard (Campaign Calendar → Website Events), which commits back to
  this file. You can also edit it here by hand if you ever need to.
- **`events.js`** — the widget that renders the events on the website.

This repo is public on purpose: the website and the CDN read from it directly,
which is what makes the events load instantly for visitors. It holds nothing
but the public events listing — no keys, no customer data.

## Putting it on a page (Simvoly, HighLevel, anywhere)

Add an HTML / custom-code block containing:

```html
<div id="blw-events"></div>
<script src="https://cdn.jsdelivr.net/gh/smart1marketing/blw-events@main/events.js"></script>
```

That's the whole install. The widget builds its own month tabs from whatever
is in the feed, hides events once their date has passed, and keeps the same
card design and RSVP / Add to Google / Add to Apple+Outlook buttons the site
used before.

## Event shape

```json
{
  "id": "2026-10-03-13th-annual-songwriters-fest",
  "title": "13th Annual Songwriters Fest",
  "date": "2026-10-03",
  "time": "16:00",
  "location": "13750 Rosewood Dr NE, Thornville, OH 43076",
  "host": "Buckeye Lake Winery",
  "description": "",
  "url": "",
  "source": "manual"
}
```

`url` overrides the RSVP button for that one event (e.g. a specific Facebook
event link); leave it blank to fall back to the page-level `rsvpUrl`.
