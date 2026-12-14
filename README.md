# Reflection Check-In

A weekly self-reflection tool for middle and high school students to rate
their growth in key human skills, reflect on what they did, and see how
they're improving over time.

**Live demo:** https://gnaneshpopur1.github.io/reflection-checkin/

![Reflection Check-In growth chart](screenshot.png)

## Who it's for
Students in grades 6–12, and teachers who want a simple way for students
to reflect on skills that grades don't capture.

## The problem
Skills like teamwork and perseverance matter for long-term success, but
students rarely get a chance to reflect on them. Paper reflections get
lost, and neither students nor teachers can see growth over time.

## Skills rated (1–5 scale)
1 = Beginning · 2 = Developing · 3 = Proficient · 4 = Advanced · 5 = Expert
- Teamwork
- Communication
- Perseverance
- Curiosity
- Time management

## Features
- **Tap-to-rate meters** for each skill (tap a level again to clear it)
- **Results card** showing strongest skill(s), skill(s) to focus on, and the
  average, with ▲/▼ changes since the last check-in
- **Growth chart** of every skill across check-ins, with hover/tap details
- **History** of past check-ins, with the option to delete one or clear all
- **Personal goal** for next time
- **"Copy for my teacher"** button that creates a plain-text summary
- Works on phones and desktops

## How it works
- Plain **HTML, CSS and JavaScript**, with no frameworks or libraries.
  The growth chart is an SVG drawn by hand in `script.js`.
- All skills are defined in one list (`SKILLS` in `script.js`), and the page
  builds its rating meters from that list.
- Check-ins are saved in the browser with **localStorage**. Each one stores
  an ISO timestamp, the rating scale used, the scores, the reflection, and the goal.
- Check-ins saved by older versions (1–4 scale, no timestamp) are upgraded
  automatically and kept out of comparisons with the current 1–5 scale.

```
index.html   page structure
style.css    layout, colors, dark theme
script.js    ratings, results, chart, history, storage
favicon.svg  site icon
```

To run it locally, download the files and open `index.html` in a browser.

## Privacy and security
- No data leaves the device. There is no server, account, or tracking.
- Everything a student types is escaped before it is shown on the page,
  so text like `<script>` is displayed as plain text instead of running (XSS protection).
- Because data lives in one browser, clearing browser data removes it.

## How I built it with AI
I used AI as a pair programmer throughout this project:
- **Planning:** I picked the idea based on the K–12 human-skills work at
  IMPACTER Pathway, and used Claude to help turn it into a written spec
  (this README) and a step-by-step build plan.
- **Building:** Claude generated the code. I set up the repo and GitHub Pages,
  ran the app, and directed each change: switching to a 1–5 scale, letting
  students un-select a rating, a darker theme, splitting the code into
  HTML/CSS/JS files, and cleaning up the code structure.
- **Testing and debugging:** I tested each version in the browser and fixed
  issues as they came up, such as IDE warnings about the inline styles
  in `script.js`, and layout problems on mobile.

What I learned: AI makes it fast to get a working first version, but I still
had to check the output, test edge cases, and decide what the product
should actually do.

## Future ideas
- **Teacher dashboard:** students submit to a shared database
  (e.g. Firebase or Supabase) with logins, so teachers can see class-wide
  trends and which students might need a check-in. This would need careful
  handling of student data under FERPA and role-based access.
- **Export to CSV** so teachers can use the data in spreadsheets or other tools.
- **Rotating reflection prompts** so students get a fresh question each week.
- **Custom skills** so a school can use its own "portrait of a graduate"
  competencies instead of the default five.
- **AI-written feedback** that suggests one concrete next step based on a
  student's scores and reflection, reviewed by the teacher before it is shared.
- **Streaks and reminders** to build a weekly reflection habit.
- **Accessibility review** with a screen reader, plus language options
  for multilingual families.