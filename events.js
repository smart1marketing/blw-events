/**
 * Buckeye Lake Winery — events widget
 * ---------------------------------------------------------------
 * Drop this into any page (Simvoly, HighLevel, anywhere):
 *
 *   <div id="blw-events"></div>
 *   <script src="https://cdn.jsdelivr.net/gh/smart1marketing/blw-events@main/events.js"></script>
 *
 * It reads events.json from this same repo, builds the month tabs from
 * whatever is in the feed, and renders the same cards the site already used
 * (RSVP on Facebook / Add to Google / Add to Apple+Outlook).
 *
 * Events are edited in the Marketing Hot Sheet dashboard — nobody has to
 * touch this page again.
 */
(function () {
  "use strict";

  // Where this <script> tag sits on the page — used when the page hasn't got a
  // container of its own (page builders often strip stray divs).
  var SELF = document.currentScript;

  var FEEDS = [
    "https://raw.githubusercontent.com/smart1marketing/blw-events/main/events.json",
    "https://cdn.jsdelivr.net/gh/smart1marketing/blw-events@main/events.json",
  ];
  var MOUNT_ID = "blw-events";
  var DEFAULT_RSVP = "https://www.facebook.com/BuckeyeLakeWinery/events";

  // ------------------------------------------------------------ styles
  // Same look the hand-coded block had, so the page doesn't change.
  var CSS = [
    ".blw-events-widget{font-family:Arial,sans-serif;max-width:1100px;margin:0 auto;color:#222}",
    ".blw-events-title{text-align:center;margin-bottom:20px}",
    ".blw-events-title h2{font-size:32px;margin-bottom:8px;color:#7a1f2b}",
    ".blw-tabs{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin-bottom:25px}",
    ".blw-tabs button{border:none;background:#7a1f2b;color:#fff;padding:10px 18px;border-radius:25px;cursor:pointer;font-weight:bold}",
    ".blw-tabs button.active{background:#c8a15a;color:#111}",
    ".blw-tab-content{display:none}",
    ".blw-tab-content.active{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:18px}",
    ".blw-event-card{border:1px solid #ddd;border-radius:14px;padding:20px;background:#fff;box-shadow:0 4px 14px rgba(0,0,0,.08)}",
    ".blw-event-date{font-weight:bold;color:#7a1f2b;margin-bottom:8px;font-size:15px}",
    ".blw-event-card h3{margin:0 0 10px;font-size:20px}",
    ".blw-event-card p{margin:6px 0;font-size:15px;line-height:1.4}",
    ".blw-actions{display:flex;flex-wrap:wrap;gap:10px;margin-top:14px}",
    ".blw-btn{display:inline-block;border:none;cursor:pointer;padding:10px 15px;border-radius:25px;text-decoration:none;font-weight:bold;font-size:14px}",
    ".blw-rsvp{background:#7a1f2b;color:#fff !important}",
    ".blw-cal{background:#c8a15a;color:#111 !important}",
    ".blw-btn:hover{opacity:.88}",
    ".blw-empty{text-align:center;color:#666;padding:30px 0}",
  ].join("");

  function injectStyles() {
    if (document.getElementById("blw-events-css")) return;
    var el = document.createElement("style");
    el.id = "blw-events-css";
    el.textContent = CSS;
    document.head.appendChild(el);
  }

  // ------------------------------------------------------------ helpers
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (m) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" }[m];
    });
  }

  function eventDate(ev) {
    return new Date(ev.date + "T" + (ev.time || "18:00"));
  }

  function formatDate(ev) {
    var d = eventDate(ev);
    return (
      d.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" }) +
      " • " +
      d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })
    );
  }

  function stamp(ev, hoursToAdd) {
    var d = eventDate(ev);
    d.setHours(d.getHours() + hoursToAdd);
    return d.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
  }

  function googleCalendarLink(ev, rsvpUrl) {
    return (
      "https://calendar.google.com/calendar/render?action=TEMPLATE" +
      "&text=" + encodeURIComponent(ev.title) +
      "&dates=" + stamp(ev, 0) + "/" + stamp(ev, 3) +
      "&details=" + encodeURIComponent((ev.description || "Live music at Buckeye Lake Winery.") + " RSVP on Facebook: " + rsvpUrl) +
      "&location=" + encodeURIComponent(ev.location || "")
    );
  }

  function downloadICS(ev, rsvpUrl) {
    var ics = [
      "BEGIN:VCALENDAR", "VERSION:2.0", "BEGIN:VEVENT",
      "SUMMARY:" + ev.title,
      "DTSTART:" + stamp(ev, 0),
      "DTEND:" + stamp(ev, 3),
      "LOCATION:" + (ev.location || ""),
      "DESCRIPTION:" + (ev.description || "Live music at Buckeye Lake Winery.") + " RSVP: " + rsvpUrl,
      "END:VEVENT", "END:VCALENDAR",
    ].join("\n");
    var blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
    var link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = ev.title.replace(/[^a-z0-9]/gi, "-").toLowerCase() + ".ics";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(link.href);
  }

  var MONTHS = ["January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"];

  // Group by month, and label with the year when the feed spans one.
  function monthKey(ev) { var d = eventDate(ev); return d.getFullYear() + "-" + d.getMonth(); }
  function monthLabel(ev, showYear) {
    var d = eventDate(ev);
    return MONTHS[d.getMonth()] + (showYear ? " " + d.getFullYear() : "");
  }

  // ------------------------------------------------------------ render
  function render(mount, data) {
    var rsvpUrl = data.rsvpUrl || DEFAULT_RSVP;
    var startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    // Past events stay in the feed but drop off the site on their own.
    var events = (data.events || [])
      .filter(function (e) { return e && e.title && e.date; })
      .filter(function (e) { return eventDate(e) >= startOfToday; })
      .sort(function (a, b) { return eventDate(a) - eventDate(b); });

    mount.innerHTML = "";
    mount.className = "blw-events-widget";

    if (!events.length) {
      mount.innerHTML = '<div class="blw-empty">No upcoming events posted yet — check back soon.</div>';
      return;
    }

    var years = {};
    events.forEach(function (e) { years[eventDate(e).getFullYear()] = 1; });
    var showYear = Object.keys(years).length > 1;

    var groups = [];
    var index = {};
    events.forEach(function (e) {
      var k = monthKey(e);
      if (!index[k]) { index[k] = { key: k, label: monthLabel(e, showYear), items: [] }; groups.push(index[k]); }
      index[k].items.push(e);
    });

    var tabs = document.createElement("div");
    tabs.className = "blw-tabs";
    mount.appendChild(tabs);

    groups.forEach(function (g, i) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = g.label;
      if (i === 0) btn.className = "active";

      var panel = document.createElement("div");
      panel.className = "blw-tab-content" + (i === 0 ? " active" : "");

      g.items.forEach(function (ev) {
        var card = document.createElement("div");
        card.className = "blw-event-card";
        card.innerHTML =
          '<div class="blw-event-date">' + esc(formatDate(ev)) + "</div>" +
          "<h3>" + esc(ev.title) + "</h3>" +
          (ev.description ? "<p>" + esc(ev.description) + "</p>" : "") +
          (ev.location ? "<p><strong>Location:</strong> " + esc(ev.location) + "</p>" : "") +
          (ev.host ? "<p><strong>Event by:</strong> " + esc(ev.host) + "</p>" : "") +
          '<div class="blw-actions">' +
          '<a class="blw-btn blw-rsvp" target="_blank" rel="noopener" href="' + esc(ev.url || rsvpUrl) + '">RSVP on Facebook</a>' +
          '<a class="blw-btn blw-cal" target="_blank" rel="noopener" href="' + esc(googleCalendarLink(ev, rsvpUrl)) + '">Add to Google</a>' +
          '<button type="button" class="blw-btn blw-cal blw-ics">Add to Apple/Outlook</button>' +
          "</div>";
        card.querySelector(".blw-ics").addEventListener("click", function () { downloadICS(ev, rsvpUrl); });
        panel.appendChild(card);
      });

      btn.addEventListener("click", function () {
        [].forEach.call(tabs.children, function (b) { b.className = ""; });
        [].forEach.call(mount.querySelectorAll(".blw-tab-content"), function (p) { p.className = "blw-tab-content"; });
        btn.className = "active";
        panel.className = "blw-tab-content active";
      });

      tabs.appendChild(btn);
      mount.appendChild(panel);
    });
  }

  // ------------------------------------------------------------ boot
  function fetchFeed(i) {
    i = i || 0;
    if (i >= FEEDS.length) return Promise.reject(new Error("no feed reachable"));
    return fetch(FEEDS[i] + "?t=" + Date.now(), { cache: "no-store" })
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .catch(function () { return fetchFeed(i + 1); });
  }

  function findMount() {
    var mount = document.getElementById(MOUNT_ID);
    if (mount) return mount;
    // No container on the page: drop one in right where the script tag is, so
    // the whole embed is a single <script> line.
    mount = document.createElement("div");
    mount.id = MOUNT_ID;
    if (SELF && SELF.parentNode) SELF.parentNode.insertBefore(mount, SELF.nextSibling);
    else document.body.appendChild(mount);
    return mount;
  }

  function start() {
    if (window.__blwEventsLoaded) return;   // survives a builder pasting it twice
    window.__blwEventsLoaded = true;
    var mount = findMount();
    if (!mount) return;
    injectStyles();
    mount.innerHTML = '<div class="blw-empty">Loading events…</div>';
    fetchFeed().then(function (data) {
      render(mount, data);
      postHeight();
      setTimeout(postHeight, 400);
    }).catch(function () {
      mount.innerHTML = '<div class="blw-empty">Events are taking a moment to load. ' +
        '<a href="' + DEFAULT_RSVP + '" target="_blank" rel="noopener">See them on Facebook</a>.</div>';
    });
  }

  // When this runs inside an iframe, keep the parent page informed of our
  // height so the frame can grow with the content.
  function postHeight() {
    if (window.parent === window) return;
    var h = Math.max(
      document.body.scrollHeight, document.documentElement.scrollHeight, 200);
    try { window.parent.postMessage({ blwEventsHeight: h }, "*"); } catch (e) {}
  }
  window.addEventListener("resize", postHeight);

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
