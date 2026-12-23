# Squared Up

A phone app for a new helper on a commercial flooring crew in New Jersey. It also keeps pickleball scores.

- **Jobs:** where to be and when, the lead's number, questions to ask, to-dos, notes and photos.
- **Measure:** L-shapes, closets, cutouts, stairs, and "rooms exactly alike" for hotels, offices and schools.
- **Materials:** what the job takes, seams and roll cuts, and a check to count it against what showed up.
- **Checks:** a stop sign for old floors, floor prep, and a moisture test log.
- **Hours:** start and finish times, breaks, hours past 40, and weeks to compare with a pay stub. No pay math.
- **Learn:** when to stop and ask, how each kind of floor goes down, tape measure practice, trade words, and New Jersey's rules on pay and safety.
- **Tools:** add up areas, check a corner for square, plan the first and last row, count leveler bags, and pack the bag.

There is nothing in it about customers, prices or running a business.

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

- `js/calc.js` holds the measuring and material math, `js/hours.js` the hours, `js/pickle.js` the scoring rules. `js/order.js` makes the material check and `js/job-pdf.js` the PDFs.
- `js/learn.js` holds the lessons and the New Jersey rules, each with its source. Rules change, so read the sources again now and then, fix what moved, and update the `CHECKED` date at the top.
- `tests/index.html` runs the worked examples. The page title says PASS or FAIL.
- After changing any file, raise `VERSION` in `sw.js` and in `js/views-settings.js`. Phones only pick up a new version when that number changes.

Where the numbers come from is in [SOURCES.md](SOURCES.md).

## Put it online with GitHub Pages

In the repository, open Settings, then Pages, choose "Deploy from a branch", and pick `main` and `/ (root)`. A Pages site can be opened by anyone who has the address, even when the repository is private, and a free GitHub account can only use Pages with a public repository. No jobs or hours are ever part of the site.
