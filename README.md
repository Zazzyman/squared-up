# Squared Up

A phone app for flooring installers: measure rooms, work out materials, and send a quote. It also keeps pickleball scores.

- **Jobs:** dates, to-dos, photos, and what each customer still owes.
- **Measure:** L-shapes, closets, cutouts, stairs, and "rooms exactly alike" for hotels and apartments.
- **Materials:** what to order, seams and roll cuts, an order list for the supplier, and a job sheet for the crew with no prices on it.
- **Quote:** the installer's own prices, a PDF, a signature on the screen, change orders, payments and an invoice.
- **Tools:** add up areas, check a corner for square, plan the first and last row, and count leveler bags.

It is a plain website with no build step, no account and no outside services. After the first visit it opens with no signal. Everything is saved on the phone it was typed on.

## Put it on an iPhone

1. Open the site in Safari.
2. Tap Share, then Add to Home Screen.
3. Open it from the new icon **before** adding any jobs. The home screen app and Safari keep separate storage, so jobs typed in Safari will not show up in the app.

Back up from Settings now and then, and save the file somewhere other than the phone. A phone can erase saved website data.

## Try it on a computer

Browsers will not run it straight from a folder, so start a small web server in this folder and open the address it prints:

```
python -m http.server 8000
```

## Change it

- `js/calc.js` holds the measuring and material math, `js/quote.js` the money, `js/pickle.js` the scoring rules. `js/order.js` makes the order list, and `js/quote-pdf.js` and `js/job-pdf.js` make the PDFs.
- `tests/index.html` runs the worked examples. The page title says PASS or FAIL.
- After changing any file, raise `VERSION` in `sw.js` and in `js/views-settings.js`. Phones only pick up a new version when that number changes.

Where the numbers come from is in [SOURCES.md](SOURCES.md).

## Put it online with GitHub Pages

In the repository, open Settings, then Pages, choose "Deploy from a branch", and pick `main` and `/ (root)`. A Pages site can be opened by anyone who has the address, even when the repository is private, and a free GitHub account can only use Pages with a public repository. No jobs or prices are ever part of the site.
