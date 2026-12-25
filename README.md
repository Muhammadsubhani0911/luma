# Luma

Every film showing in Pakistan's cinemas, on one page. Luma collects showtimes, ticket prices and seat availability from the cinemas' own websites, so you can compare them before you book.

**Live site: https://luma-cinema-eosin.vercel.app**

![Luma home page](docs/luma.jpg)

## Features

- Showtimes from CineStar, Universal, Cinepax, CUE and Nueplex in one table
- Filter by city, date and cinema, and sort the results
- Ticket prices and seats left, where the cinema publishes them
- 3D seat preview for Cinepax shows, with a 2D plan as a fallback
- Film search, a poster carousel and CSV export
- Works on phones, with the keyboard and with reduced motion

Luma never books or buys anything. Each show links to the cinema's own site for checkout.

## Run it on your computer

You need Windows and Python 3.10 or newer.

```
git clone https://github.com/Muhammadsubhani0911/luma.git
cd luma
pip install -r requirements.txt
```

Then double-click `outputs/Luma/Start Luma.cmd`. Luma opens in your browser at http://127.0.0.1:48736/.

## Keyboard shortcuts

| Key | Action |
| --- | --- |
| `/` | Search films |
| `←` `→` | Previous or next film |
| `↑` `↓` `Home` `End` | Move through showtimes |
| `Enter` | Open the selected showtime |
| `Esc` | Close a menu or dialog |

## How it works

1. A small Python service, `luma.pyw`, reads the cinema websites, merges their listings and caches them for a few minutes.
2. The page, `Luma.html`, asks that service for films, showtimes, prices and seat plans.

`Luma.html` is a single file with its scripts, styles and fonts built in. It is generated from the source files in `work/`.

## Project structure

```
outputs/Luma/
  luma.pyw           Python service: cinema sources, caching, HTTP routes
  Luma.html          Built page (generated, do not edit)
  Start Luma.cmd     Windows launcher
work/
  luma.html          Page template
  luma.css           Base styles
  glass.css          Dark theme, menus and dialogs
  lumaui.js          Main app: data, table, filters, tickets
  opening.js         Intro animation
  slider.js          Carousel movement
  lens.js            Card positions and blurred backdrop
  reelgl.js          WebGL carousel drawing
  liquid.js          Liquid animation for menus and dialogs
  surfaces.js        Menus and panels
  find.js            Search dialog
  hall.js            3D theater and seat picking
  chair.*            Seat model and the script that makes it
  seed.json          Film list shown while live data loads
  covers.json        Built-in poster thumbnails
  lumabuild.cjs      Builds Luma.html
  vercelbuild.cjs    Packages the app for Vercel
  checkwide.cjs      Browser test
```

## Make changes

You need Node.js. The test also needs Google Chrome.

```
npm ci --prefix work
node work/lumabuild.cjs
node work/checkwide.cjs
```

Edit the files in `work/`, then rebuild. Edit `luma.pyw` directly and restart it to see the change.

## Deploy to Vercel

Build the page first, then:

```
node work/vercelbuild.cjs
cd outputs/Vercel
npx vercel deploy --prod
```

## Known limits

- Listings depend on the cinema websites. When one is down or changes its pages, its shows can be missing.
- Seat previews are only available for Cinepax, and only while its booking system responds.
- On the live site, the first request after a quiet period can take 20 to 25 seconds.
- All times are Pakistan time.

Film posters and cinema names belong to their owners.
