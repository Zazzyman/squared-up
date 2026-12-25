# Squared Up

A phone app for a new helper on a commercial flooring crew in New Jersey. It also keeps pickleball scores.

- **Today:** clock in and out, the tools, today's job, and one small card with a question and a trade word for the day.
- **Jobs:** where to be and when, the lead's number. A new job asks for four things and is only made when you tap Save. Each job holds questions to ask, to-dos, notes and photos. Mark each room as it goes from bare slab to done and the floor on the job page fills in.
- **Measure:** L-shapes, closets, cutouts, stairs, and "rooms exactly alike" for hotels, offices and schools.
- **Materials:** what the job takes, seams and roll cuts, and a check to count it against what showed up.
- **Checks:** a stop sign for old floors, floor prep, and a moisture test log.
- **Hours:** start and finish times, breaks, hours past 40, and weeks to compare with a pay stub. No pay math. "My record" adds up the square feet, days and kinds of work.
- **Learn:** when to stop and ask, the tools a lead asks for by name with a drawing of each, how each kind of floor goes down, carpet tile patterns, trade words, 52 phrases of job site Spanish that the phone reads out loud, and New Jersey's rules on pay and safety. Each lesson has a short quiz or a drill, and passing it lays a tile on the Learn floor.
- **Tools:** each one is a few boxes and one answer.
  - Measure: tape math, converting, adding up areas.
  - Lay it out: room layout with center lines and cut sizes, first and last rows, corners, even spacing, angle cuts, tile patterns.
  - How much to bring: cartons, carpet or sheet vinyl off the roll with a cut list, glue, cove base, stairs, doorway strips, leveler bags, bags of anything else, and how many cart trips it takes. Coverage is typed in from the label.
  - On the job: timers, a punch list with photos for each job, a temperature and humidity log, and packing the bag.
- **Pickleball:** tap the side that won the rally. It keeps the score, the call, who serves and where everyone stands, for singles and doubles. A round robin for 4 to 12 people on up to 3 courts picks new partners each round, keeps sit-outs fair and adds up the standings.

A short film plays the first time it opens, then once a day. There is another when a floor is all down, a lesson is passed or a match is won. All of them can be skipped, the daily one can be turned off in Settings, and phones set to reduce motion get still pictures.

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
- `js/views-tools.js` and `js/views-site.js` hold the tools. Their math is in `js/calc.js`, with an example worked by hand for each in `tests/tests.js`.
- `js/quiz.js` holds the quiz questions. Every answer has to come from that lesson's page. `js/record.js` works out how far along rooms, jobs and lessons are.
- `js/gl.js` draws the floors in 3D with plain WebGL 2, and `js/scenes.js` sets up the pictures and the films. Nothing is downloaded for them. `js/floors.js` has flat drawings for phones without 3D.
- `fonts/cut.ttf`, the lettering for the numbers, was drawn for this app. `python make/font.py` writes it again.
- `js/learn.js` holds the lessons, the tool names and the New Jersey rules, each with its source. `js/gear.js` draws the tools. Rules change, so read the sources again now and then, fix what moved, and update the `CHECKED` date at the top.
- `tests/index.html` runs the worked examples. The page title says PASS or FAIL.
- After changing any file, raise `VERSION` in `sw.js` and in `js/views-settings.js`. Phones only pick up a new version when that number changes.

Where the numbers come from is in [SOURCES.md](SOURCES.md).

## Put it online with GitHub Pages

In the repository, open Settings, then Pages, choose "Deploy from a branch", and pick `main` and `/ (root)`. A Pages site can be opened by anyone who has the address, even when the repository is private, and a free GitHub account can only use Pages with a public repository. No jobs or hours are ever part of the site.
