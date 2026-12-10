# BODMAS Practice

Endless, randomly generated BODMAS (order of operations) questions for students.

**Live:** https://ashmeet10.github.io/bodmas-practice/

## Features
- **No question bank** – every question is built procedurally as a random expression tree (3–5 small whole numbers, `+ − × ÷`, brackets where needed, occasional squares).
- **Not too hard** – answers and every intermediate step are whole numbers between 0 and 999, final answers ≤ 200, divisions are always exact.
- **Unique** – recently shown questions are tracked in a bounded in-memory set (max 2000), so nothing repeats in a session.
- **Feedback** – correct: pop + confetti, then next question. Wrong: shake, correct answer with a step-by-step BODMAS solution, then next question.
- **No data stored** – no cookies, localStorage, network calls or analytics. Refreshing resets everything.
- **Lightweight** – plain HTML/CSS/JS, no dependencies, fixed reusable confetti pool, single timer, respects `prefers-reduced-motion`.

## Run locally
```sh
python3 -m http.server
```
Then open http://localhost:8000.
