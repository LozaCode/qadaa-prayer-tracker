# Qadaa Prayer Tracker, the website

Read `README.md` for what each file does and where data lives. The rules here are the ones that are easy to break.

## Releases
- Small fixes go to `main` (live), and `dev` is kept the same as `main`. A new feature stays on its own branch until the owner says "go live".
- Raise the `build` meta tag in `docs/index.html` with every release, or open pages keep the old version.
- A change to the phone view has to be made in the phone app too (`LozaCode/qadaa-app`).
- Commit as LozaCode or Claude. No personal names, and no email other than lozacode.company@gmail.com.

## Code
- No build step: `docs/` is served as it is. No scripts inside HTML, because `docs/_headers` blocks them. New code and styles go in the file for their topic in `docs/js/` and `docs/css/` (listed in `README.md`), and the order they load in stays as it is.
- Text that a person typed, or that came from outside, is escaped before it goes into HTML.
- Every new action that changes counts, the goal or marked days adds an undo step to `hist`.
- Every new text is written in English and Arabic. Arabic nouns after a number go through `arN`.
- The usage counter holds daily totals only: no IDs, no counts, no city. Change the privacy pages before counting anything more.

## Design
- Nothing moves, resizes or flickers when a button is pressed. The computer page fits one screen of about 1536 x 710.
- Computer and phone styles split at 621px. A phone change must not alter the computer view.
- Text sizes 12, 14, 16, 20, 24 and 40. Corners `--r1` to `--r3` (8, 12, 18). One `--green` and one `--red`.

## Before pushing
- Check computer and phone sizes, English and Arabic, light and dark.
