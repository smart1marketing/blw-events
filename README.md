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

Simvoly's HTML blocks strip `<script>` tags, so use the iframe — it's plain
HTML and works in any builder:

```html
<iframe src="https://smart1marketing.github.io/blw-events/embed.html"
        title="Upcoming Events"
        style="width:100%;height:900px;border:0;overflow:hidden;"
        loading="lazy"></iframe>
```

Pick the height to suit the page: only one month shows at a time, so 900px
usually sits right. Big gap underneath? Go shorter. Scrollbar inside the
frame? Go taller. The dashboard has a dropdown that writes the snippet for
you.

The widget builds its own month tabs from whatever is in the feed, hides
events once their date has passed, and keeps the same card design and RSVP /
Add to Google / Add to Apple+Outlook buttons the site used before.

<details>
<summary>Script version (for builders that allow scripts)</summary>

```html
<script src="https://cdn.jsdelivr.net/gh/smart1marketing/blw-events@main/events.js"></script>
```

</details>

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
