<div align="center">

<img src="assets/icon-192.png" width="104" alt="YENA FANS">

# YENA FANS

**Unofficial fan site for YENA (최예나) · auto-updated daily**

[繁體中文](README.md) ｜ **English** ｜ [한국어](README.ko.md)

[![Visit site](https://img.shields.io/badge/%F0%9F%90%A5%20Visit%20site-ff4f9a?style=for-the-badge)](https://mintguesss.github.io/yena-fansite/)

[![Auto update](https://github.com/mintguesss/yena-fansite/actions/workflows/update.yml/badge.svg)](https://github.com/mintguesss/yena-fansite/actions/workflows/update.yml)
![License](https://img.shields.io/github/license/mintguesss/yena-fansite?color=ffd23f)
![Languages](https://img.shields.io/badge/lang-%E4%B8%AD%E6%96%87%20%7C%20EN%20%7C%20%ED%95%9C%EA%B5%AD%EC%96%B4-c7a6ff)

<img src="docs/screenshots/home.jpg" width="860" alt="Home page">

</div>

<br>

## ✨ What's on the site

<table>
<tr>
<td width="33%" valign="top">

### 📅 Schedule
Korean times **converted to your local time**, live countdowns, maps, and one-click Google / Apple Calendar.

</td>
<td width="33%" valign="top">

### 🎵 Music
Album covers, full tracklists and **30-second previews**, with links to Apple Music, Spotify and Melon.

</td>
<td width="33%" valign="top">

### 📰 News
Chinese, Korean and English news collected automatically, **headlines machine-translated**, with photos and summaries.

</td>
</tr>
<tr>
<td valign="top">

### 📸 Gallery
Pictorials, award shows and press photos — **download originals or a whole album as zip**, and share any single photo.

</td>
<td valign="top">

### 🏆 Records & merch
Music show wins, awards, and album / season's greetings sales with pre-order countdowns.

</td>
<td valign="top">

### 💛 Fan zone
Fan event submissions, a fan guide, the YENA quiz and a fandom glossary.

</td>
</tr>
</table>

> 🔍 Site-wide search (press `/`) · 🌐 中文 / English / 한국어 · 🌙 Dark mode · 📱 Installable on your home screen · 🔗 Rich previews on LINE / Discord / X · 🎂 Special themes on birthdays and anniversaries
>
> 🐥 **Walking duck**: roams the page and talks in YENA's voice when tapped; hold it for 5 s to pick it up and drop it top-left to park it. Several easter eggs make YENA pop out.
> 🎮 **Duck Playground**: daily check-in stamps, duck outfits, unlockable original wallpapers, a phone lightstick and a YENA puzzle.

<br>

## 📸 Screenshots

<table>
<tr>
<td width="50%"><img src="docs/screenshots/music-detail.jpg" alt="Release details"><br><sub>🎵 Releases: cover, tracklist, previews and related videos</sub></td>
<td width="50%"><img src="docs/screenshots/schedule-detail.jpg" alt="Event details"><br><sub>📅 Events: local time, countdown, map, add to calendar</sub></td>
</tr>
<tr>
<td><img src="docs/screenshots/gallery-lightbox.jpg" alt="Gallery"><br><sub>📸 Gallery: full view, download, share a single photo</sub></td>
<td><img src="docs/screenshots/birthday.jpg" alt="Birthday theme"><br><sub>🎂 The special theme on her birthday (9/29)</sub></td>
</tr>
</table>

<table>
<tr>
<td align="center" width="50%"><img src="docs/screenshots/home-mobile-dark.jpg" width="260" alt="Mobile dark mode"><br><sub>📱 Mobile + dark mode</sub></td>
<td align="center" width="50%"><img src="docs/screenshots/news-mobile.jpg" width="260" alt="Mobile news"><br><sub>🌐 Korean headlines auto-translated</sub></td>
</tr>
</table>

<br>

## ✍️ Submit fan events, schedules or merch

Running a birthday café or support ad, or know a schedule the site is missing? Submissions are welcome!

1. On the site, open **Fans → Fan events**, **Schedule** or **Merch** and press **✍️ Submit**.
2. Fill in the GitHub form (a free GitHub account is required) and include an official announcement or event link.
3. Once a maintainer approves it, **it goes live within minutes** — fan events are added to the schedule too.

> Please don't include private contact details. Found a mistake? Use "Submit / report an error" in the site footer.

<br>

## ❓ FAQ

<details>
<summary><b>How often is the data updated?</b></summary>
<br>
News, releases, videos, awards and photos are fetched automatically. The schedule is set to hourly, but GitHub's free scheduler often delays or skips runs, so in practice it updates about every 8–20 hours (roughly 1–3 times a day, depending on GitHub load). The footer shows the last update time.
</details>

<details>
<summary><b>Why are some headlines still in Korean or Chinese?</b></summary>
<br>
Headlines are translated with a free service that has a daily quota, so new articles are translated over the next few updates. You can also use "Translate article" on any news item.
</details>

<details>
<summary><b>Can I download the photos? What about copyright?</b></summary>
<br>
Yes — download originals or a whole album as zip from the gallery, for personal use only. All photos belong to their copyright holders (agency, media, photographers); the site only links to them with credit and will remove anything on request. Some outlets block direct downloads; in that case the original opens in a new tab so you can save it manually.
</details>

<details>
<summary><b>How do I add it to my home screen?</b></summary>
<br>
Android / desktop: "📲 Add to home screen" in the site footer. iPhone: open it in Safari and tap Share → Add to Home Screen.
</details>

<details>
<summary><b>Is this an official site?</b></summary>
<br>
No. It's a fan-made, unofficial site with no affiliation with YENA or her agency. Official announcements always take precedence.
</details>

<details>
<summary><b>Can I reuse this for my own idol's fan site?</b></summary>
<br>
Yes! The code is <a href="LICENSE">MIT licensed</a> — just keep the license notice. Photos, news and other third-party content are not covered (see <a href="NOTICE">NOTICE</a>).
</details>

<br>

## 🛠️ For maintainers

<details>
<summary><b>Expand</b></summary>

<br>

Plain HTML / CSS / JavaScript — no build step or dependencies.

| Data | File / source | Updated |
| --- | --- | --- |
| Curated content | `js/data.js` | By hand |
| News, photos, summaries | Bing News RSS + article og tags | Auto |
| Headline translation | MyMemory free API (≈4000 chars per run, cached) | Auto |
| Covers, tracklists, previews | iTunes API | Auto |
| Official videos, subscribers | YouTube RSS | Auto |
| Awards, music show wins | English Wikipedia | Auto |
| CC-licensed photos | Wikimedia Commons | Auto |
| YENA IG / SNS photos | Bluesky public API (a few fan accounts that repost originals, see `BSKY_ACCOUNTS`) | Auto |
| Full pictorial sets | Photos in pictorial articles stored next to the cover image | Auto |
| Official X photos | Public data behind X's embedded timeline (X's picks, not the latest; accumulated over time) | Auto |
| Fan submissions | GitHub Issues labeled `approved` | After review |
| Schedule detected from news | Dates + words like "perform" / "airs" / "pop-up" / "comeback" in collected news (incl. Korean day-only dates, last 30 days to next 5 months, controversy news excluded), tagged "📰 From news" (unconfirmed) | Auto |
| Video / feed title translation | Same MyMemory API (hashtags stripped) | Auto |

- Auto data lives in `data/auto.json`, refreshed on a schedule by `.github/workflows/update.yml` (set to hourly; about every 8–20 hours in practice) running `scripts/update.mjs`. Share-preview pages (`s/`) are generated at deploy time by `scripts/build-share.mjs`.
- **Update now**: GitHub → Actions → Auto update & deploy → Run workflow.
- **Approve a submission**: add the `approved` label to the issue; remove it or close the issue to unpublish.
- **Local preview**: `python -m http.server 5520`, then open <http://localhost:5520>. URL options: `?today=2026-09-29` (special-day preview), `?theme=dark`.
- After editing `css/` or `js/`, bump the `?v=` number in `index.html`.
- ⚠️ **The repo must stay public** — GitHub Pages isn't available for private repos on the free plan.
- UI strings: `js/i18n.js`; long-form content (guide, quiz, glossary): `js/content.js`.

</details>

<br>

## 📄 License

Code is [MIT](LICENSE) licensed. Photos, news, album artwork and other third-party content belong to their respective owners — see [NOTICE](NOTICE). The duck illustration is original.

<div align="center"><br><sub>Made with 💛 by Jigumi, for Jigumi 🐥</sub></div>
