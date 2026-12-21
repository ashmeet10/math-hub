# MathHub

A touch-friendly maths playground. Explore nine topic trails on Navi’s illustrated map without choosing a school year. Tap, hover or focus a trail for a preview. Practice runs in the browser with no accounts or saved student data.

**Live:** [Navi’s Number Park](https://ashmeet10.github.io/math-hub/)

**Access:** The GitHub Pages site is public. Anyone with a lesson URL can open it without signing in. To limit access to a class, use a host that checks sign-in and class membership before serving any page or asset, then disable the public Pages deployment.

## Explore the topic trails

| Trail | What children can do |
| --- | --- |
| [Decimal Docks](https://ashmeet10.github.io/math-hub/trail.html?trail=decimals) | Read tenths to thousandths, spot comparison mistakes, order equivalent-sized fraction pieces, calculate with all four decimal operations, and connect fractions, percentages and quantities in both directions. |
| [Number Observatory](https://ashmeet10.github.io/math-hub/trail.html?trail=numbers) | Build three- to seven-digit numbers, cross zero on signed number lines, reason about rounding boundaries, and explore factor pairs, common multiples, parity, primes, composites and squares. |
| [Strategy Market](https://ashmeet10.github.io/math-hub/trail.html?trail=operations) | Use mental shortcuts and written strategies, multiply multi-digit numbers, interpret remainders, estimate, compare delivery costs, and calculate discounts and change. Links to the existing BODMAS trail. |
| [Workshop Wharf](https://ashmeet10.github.io/math-hub/trail.html?trail=measurement) | Choose and convert metric units; measure gardens and missing sides; read clocks, calendars and shuttle timetables; estimate, measure and build angles. |
| [Compass Camp](https://ashmeet10.github.io/math-hub/trail.html?trail=space) | Explore polygons, solids, nets and slices; translate, reflect and rotate; find symmetry; navigate grid references and signed coordinates. |
| [Data Lookout](https://ashmeet10.github.io/math-hub/trail.html?trail=statistics) | Record a bird tally; read and compare tables, pictographs, column graphs, dot plots and line graphs; describe distributions and find mean, median, mode and range. |
| [Chance Carnival](https://ashmeet10.github.io/math-hub/trail.html?trail=probability) | Use chance words, build complete sample spaces, compare event likelihoods and express probabilities as fractions, decimals and percentages. |

Pick an activity tile, ask Navi for a clue, then tap **Still stuck? Show me a step** for more help without submitting. The review stays until **Next puzzle**. Each trail also has a shuffled deck of 55 maths jokes with tap-to-reveal teaching punchlines.

**No repeats in a practice run:** puzzles already shown on the open lesson page are not served again, even when switching activity tiles. Reordering answer buttons does not make a new puzzle. When no fresh puzzle is found, the activity stops instead of recycling one. History is memory-only: reloading or opening the page anew starts a new run, so questions can recur across visits.

## Fraction Studio

Pick one of six game tiles: addition or subtraction with simple fractions or mixed numbers, or finding the bigger or smaller fraction. Use touch or the arrow keys to choose. Ask Navi for a clue about the current puzzle without submitting an answer. Equivalent answers (including improper fractions) count as correct. After each answer, Navi draws equal-width whole strips. Switch between original and common cuts when denominators differ; dotted pieces show additions and crossed-out pieces show subtractions. The student controls when to move on.

Build an answer without typing slashes: put the numerator on top and the denominator below. For a mixed number, add the whole part in the left box. For a whole-number answer, use only that box. Navi celebrates equivalent answers and shows how to reduce the fraction or group the pieces into wholes.

## BODMAS Practice
- **Ask Navi** – tap the guide for the first operation to try, without revealing the answer. Reduced-motion mode keeps clues and high fives available without movement.
- **No question bank** – every question is built procedurally as a random expression tree (3–5 terms, `+ − × ÷`, brackets where needed, and occasional squares, cubes, square roots or cube roots). Roots use only perfect squares or cubes, and worked steps show the matching multiplication.
- **Not too hard** – answers and every intermediate step are whole numbers between 0 and 999, final answers ≤ 200, divisions are always exact.
- **Unique practice** – BODMAS remembers expression identities for the whole run, up to 8,192 questions, without saving answers.
- **Correct answer** – a short celebration, then the next question. Confetti and ten other effects play in shuffled order; reduced-motion mode uses text feedback instead.
- **Wrong answer** – the original expression, submitted answer, correct answer and numbered calculations stay on screen. Only **Next question** ends the review.
- **Tablet and phone layout** – the order guide sits beside the worksheet on iPad and below it on smaller screens. Touch targets are at least 48 CSS pixels tall.
- **No data stored** – no cookies, localStorage, network calls or analytics. Refreshing resets everything.
- **Lightweight** – plain HTML/CSS/JS, no production dependencies. All celebrations reuse 20 particles. Only correct answers schedule a timer.

## Run locally
```sh
python3 -m http.server
```
Then open http://localhost:8000.

## Mobile and memory checks
With the local server running, use Node 20+ in a second terminal:

```sh
cd tests
npm ci
npx playwright install --with-deps chromium webkit
npm test
ENGINE=webkit npm test
```

The tests cover hub navigation and previews, fraction generation and equivalent answers, diagram sizes and wrong-answer review, as well as BODMAS practice in iPad portrait and landscape, iPhone, and a 320-pixel layout.

The Chromium memory test drives 6,000 mixed submissions per device profile using accelerated feedback timers. After 3,000 warm-up rounds, it samples the garbage-collected JS heap, DOM nodes and event listeners every 1,000 rounds. It flags growth of 1 MiB or more above the warm heap, more than five additional nodes, or more than two additional listeners. These are browser-emulation measurements, not physical iOS memory readings.
