<img src="docs/logo.svg" alt="" width="72">

# Qadaa Prayer Tracker

Tracks missed (qadaa) prayers: separate counters for Fajr, Dhuhr, Asr, Maghrib and Isha plus a total, a daily goal (1 or 2), and English/Arabic. Fasting has its own page and counter: days owed per Ramadan, a calendar and a weekly goal. Feeding the poor has two more counters: meals owed for missed fasts (one for each day left in the fasting counter, unless a number is typed), and meals given for Allah.

Live site: https://qadaa-prayer-tracker.pages.dev/ (Cloudflare Pages, connected to `LozaCode/qadaa-prayer-tracker`, from the `docs/` folder of `main`).

## Where data lives
- **No sign-in needed.** Counts are always saved in the browser (localStorage key `qadaa-data`).
- **Optional Google sign-in** syncs them to a hidden `appDataFolder` file (`qadaa.json`) in the user's own Google Drive (scope `drive.appdata`, plus `email` to show the account). The site owner never holds anyone's counts.
- Sign-in uses Google's OAuth 2.0 token flow by redirect (no popups). OAuth client: project `missed-prayers-5d639`, origin `https://qadaa-prayer-tracker.pages.dev`, redirect URI `https://qadaa-prayer-tracker.pages.dev/`.
- When a device that has its own counts signs in to an account whose Drive already has different counts, the user picks which to keep. After that, changes from every device are added together (`merge.js`), using the last copy both sides had (localStorage key `qadaa-base`). Only a number typed on two devices at once can't be added up; there the newest wins.
- The Google sign-in lasts an hour. It is renewed when the page opens. In the middle of using the page, "Reconnect" shows instead, so nothing being typed is lost.

## Anonymous usage totals
- The site and the phone app add 1 to a daily total for actions such as "goal completed". `docs/_worker.js` receives them at `/count`; `docs/_routes.json` keeps it away from every other page. No IDs, IP addresses, cookies or prayer counts are saved. It stops counting an action after 20,000 a day, and slows down bursts, so nobody can fill the database.
- It needs a Cloudflare D1 database bound to the Pages project as `DB`, for Production and Preview. It makes its own table. Without it nothing is counted and the site works as usual.
- Totals: https://dev.qadaa-prayer-tracker.pages.dev/stats, behind the Cloudflare Access login of the preview copies.
- A new action goes in `EVENTS` in `_worker.js`, then `hit('name')` where the action happens in `docs/js/`. If it says more than the privacy pages do, update them first.

## Files
- `docs/index.html`: the page. It loads every file below in order. Raise the `build` meta tag with every release
- `docs/boot.js`: the few lines that run before the first paint
- `docs/js/`: the code, one file per topic. They share one set of names and load in this order, so a file can use the ones above it right away, and the ones below it only once the page has loaded:
  - `base.js`: the update check, the usage counter, what is saved in memory, small helpers
  - `texts.js`: every text, in English and Arabic
  - `prayers.js`: the five cards, today's goal, Undo and its message
  - `past-days.js`: the calendar of past days
  - `panels.js`: Set counts, Reset, the confirm pop-up, the phone menu, the language button
  - `calculator.js`: the missed-prayer calculator and its date picker
  - `times.js`: prayer times, the city picker, the clock, light and dark, the test bar on dev
  - `merge.js`: brings together changes made on this device and in Google Drive
  - `storage.js`: saving in the browser, Google sign-in and Google Drive
  - `phone.js`: the phone Home screen and bottom tabs
  - `fasting.js`: the fasting page
  - `feeding.js`: the feeding page
  - `celebration.js`: the crescent and doaa when the goal is reached
  - `start.js`: the first drawing, and a new day at midnight
- `docs/sw.js`: a copy of the site's files in the browser, so it opens without a connection. The network always comes first, so a release needs no change here
- `docs/css/`: the styles, one file per topic. A later file wins over an earlier one: `base.css`, `panels.css`, `header.css` (also the page sky and the menu), `phone.css`, `computer.css`, `effects.css` (celebration and pop-ups), `fasting.css`, `feeding.css`
- `docs/_worker.js` and `docs/_routes.json`: the anonymous usage totals
- `docs/_headers`: security headers. Scripts written inside a page are blocked, so code goes in the `.js` files; a new outside address has to be added to `connect-src`
- `docs/cities.json`: the countries and cities in the location picker
- `docs/fonts/`: the fonts, served from the site itself, with their licences
- `docs/logo.svg`, `favicon.*`, `icon-*.png`, `apple-touch-icon.png`, `og.png`, `manifest.webmanifest`: the logo (also used by the phone app), in the sizes browsers and phones ask for. `og.png` has the app's name in the picture
- `docs/privacy.html`, `docs/terms.html`: the website's policies (EN and AR); Google's consent screen links to the privacy page
- `docs/app-privacy.html`, `docs/app-terms.html`: the same for the phone app
- `docs/google08f731adc0b3d123.html`: proves to Search Console that we own the site. Keep it

## Branches
- `main`: the live site. `dev`: a copy of it for trying things, with a test bar
- `app`: the built web preview of the phone app, published by `tool/preview.sh` in the app's repo. Don't edit it by hand
- Any other branch: a feature that isn't live yet, at `https://<branch>.qadaa-prayer-tracker.pages.dev`

## Deploy
Push to `main`; Cloudflare Pages publishes `docs/` within about a minute. `docs/_headers` also turns off long browser caching (except for fonts).
