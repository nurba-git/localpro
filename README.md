# LocalPro — web app (Stage 7, design to code)

Mobile-first website and PWA for booking verified local specialists in Almaty.
Course CSS3006 · group 202610:CSS3006-ENG-1 · Seifulla Nurali, Sagidulla Nurbakyt.

## Run

No build step. Serve the folder with any static server:

```
python -m http.server 5173
```

Open http://localhost:5173. Demo SMS code: **1234**.

Live version: GitHub Pages (see *Publish* below).

## Main client path

Home → Search + filters → Specialist profile → Booking (service → time → address → summary) → SMS sign-in if needed → Request sent → My bookings.

| Requirement | Where |
|---|---|
| FR-01 guest browses without signing in | all pages except "My bookings" open without sign-in |
| FR-02 sign-in when booking, then back to the same step | `submitBooking()` → `viewSignIn('book')` → `signInDone()` returns to step 4 |
| FR-03 filters | category chips, price, rating, district, free today, sort |
| FR-04 price, rating, verification on cards | `card()` |
| FR-05 only free slots, total before confirming | `slotFree()`, step 4 summary |
| FR-06 cancel / reschedule up to 2 h before | `bookingCard()` + confirm dialog |
| FR-07 chat per booking | `chatSheet()` |
| FR-08 one review per completed booking | `reviewSheet()` |
| SMS sign-in: 5 attempts, then 15-minute lock | `submit` handler, `data-form="code"` |
| KK / RU / EN, RU by default, prices in ₸ | `js/i18n.js`, language switch in the header |
| FR-12 10% fee on the specialist's balance after the visit, settled weekly | `viewMaster()` — specialist dashboard (demo) |
| PWA | `manifest.webmanifest`, `sw.js` |

## Specialist mode (demo)

Profile → **Режим мастера (демо)**, or the footer link, opens `#master`. Pick which specialist you are; requests you made as a client in the same browser arrive there. Accept, decline (the client sees "Declined by specialist") or mark a visit done. The earnings card shows the 10% LocalPro fee.

## Quality

Lighthouse 13, mobile, local server: Accessibility 100 (home, search, profile, specialist dashboard), Best practices 100, SEO 100, Performance 85–88 on home and 91 on search.

## Structure

```
index.html            shell, icon sprite, dialogs
css/app.css           tokens from the Figma UI kit + components + breakpoints 360 / 768 / 1024+
js/i18n.js            strings in three languages
js/data.js            sample specialists (not real people)
js/app.js             router, views, booking logic
sw.js, manifest.webmanifest, icons/
```

Data is demo data kept in the browser (localStorage). There is no server yet, so a booking is a local record.

## Publish on GitHub Pages

1. Create an empty public repository on github.com, for example `localpro` (no README, no .gitignore).
2. In this folder:
   ```
   git remote add origin https://github.com/<your-account>/localpro.git
   git push -u origin main
   ```
3. On GitHub: **Settings → Pages → Build and deployment → Deploy from a branch**, branch `main`, folder `/ (root)`, **Save**.
4. After about a minute the site is live at `https://<your-account>.github.io/localpro/`.

All paths are relative, so the site and the service worker work under the `/localpro/` sub-path.

