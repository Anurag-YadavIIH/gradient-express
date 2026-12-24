# Add or correct a lesson

Lessons are plain text files in `src/content`. You do not need to touch any code.

Each line starts with one character that says what it is:

| Start | Meaning |
|---|---|
| `@` | New stop: `@ id \| Title` |
| `I` | The idea, in plain words |
| `F` | The main formula, in LaTeX |
| `S` | One step of the derivation (repeat, at least 3) |
| `X` | Worked example with real numbers |
| `W` | Watch out: a common mistake |
| `T` | Interview question and answer: `T question \|\| answer` |
| `?` | Choice question, followed by one `+` right line and three `-` wrong lines |
| `#` | Number question, followed by `= answer \| tolerance \| expression` |
| `%` | Ordering question, followed by its lines in the right order, each starting with `\|` |
| `>` | Explanation for the question above it |

Put inline maths between `$` signs. The expression in a number question is JavaScript. The tests run it and compare it with your answer, so a wrong number cannot slip in.

Run `npm test` before you open a pull request. It checks that every stop is complete, every formula renders and every number is right.

## Add a video or notes link

Links live in `src/study.txt`. Each stop starts with `@ id`. A line starting with `v` is a YouTube video, `v videoId | Title | Channel`. A line starting with `n` is a page of notes, `n https://... | Title | Site`. Link only to free pages, and open the link once before you add it.
