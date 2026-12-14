// =====================================================================
// Reflection Check-In
// Students rate five skills on a 1–5 scale, reflect, and track growth.
// All data stays in the browser (localStorage). No server, no accounts.
// =====================================================================

// ---------- Settings: the ONE place skills are defined ----------
// To add a skill, add a line here and a color variable with the same id in style.css.
const SKILLS = [
    { id: "teamwork", name: "Teamwork", hint: "Working well with others" },
    { id: "communication", name: "Communication", hint: "Sharing ideas clearly" },
    { id: "perseverance", name: "Perseverance", hint: "Sticking with hard things" },
    { id: "curiosity", name: "Curiosity", hint: "Asking questions, exploring" },
    { id: "time-management", name: "Time Management", hint: "Planning and meeting deadlines" }
];
const SCALE = 5; // highest score
const LEVELS = ["", "Beginning", "Developing", "Proficient", "Advanced", "Expert"];
const STORAGE_KEY = "reflection-checkins";

// Short helper so we don't type document.getElementById everywhere
const $ = id => document.getElementById(id);

// CSS for a skill's color. Each skill's color lives in style.css as --<skill id>.
// (Built as a plain string so code editors don't flag the template as broken CSS.)
const skillColor = id => "var(--" + id + ")";
const swatch = id => "background: " + skillColor(id);

// Escape text before putting it into HTML, so a reflection like "<b>hi</b>"
// is shown as text and can't inject code (basic XSS protection).
function escapeHTML(text) {
    return String(text)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

// Format a saved ISO timestamp for display, e.g. "Dec 13, 2026"
function formatDate(iso) {
    const date = new Date(iso);
    if (isNaN(date)) return "Unknown date";
    return date.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

// Join names naturally: "A", "A and B", "A, B and C"
function joinNames(names) {
    if (names.length <= 1) return names.join("");
    return names.slice(0, -1).join(", ") + " and " + names[names.length - 1];
}

// =====================================================================
// Saving and loading
// =====================================================================

// Each check-in looks like:
// { id, timestamp (ISO string), scale, scores: { teamwork: 4, ... }, reflection, goal }
function loadCheckins() {
    let saved;
    try {
        saved = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
    } catch (error) {
        return []; // storage blocked or data broken: start fresh
    }
    if (!Array.isArray(saved)) return [];

    // Upgrade check-ins saved by older versions of this app:
    // - they had a display "date" string instead of a timestamp
    // - they had no "scale" (the app used a 1–4 scale back then)
    // - they had no id
    let upgraded = false;
    const checkins = saved.map((checkin, index) => {
        if (!checkin.id || !checkin.timestamp || !checkin.scale) upgraded = true;
        const parsed = new Date(checkin.timestamp || checkin.date);
        const timestamp = isNaN(parsed) ? new Date(0).toISOString() : parsed.toISOString();
        return {
            id: checkin.id || `old-${index}-${timestamp}`,
            timestamp: timestamp,
            scale: checkin.scale || 4,
            scores: checkin.scores || {},
            reflection: checkin.reflection || "",
            goal: checkin.goal || ""
        };
    });

    // Keep everything in date order (oldest first)
    checkins.sort((a, b) => a.timestamp.localeCompare(b.timestamp));

    // Save the upgraded version once, so ids stay the same from now on
    if (upgraded) saveCheckins(checkins);
    return checkins;
}

function saveCheckins(checkins) {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(checkins));
    } catch (error) {
        // storage not available: the app still works, it just won't remember
    }
}

// Only check-ins on the current scale can be compared fairly
const onCurrentScale = checkins => checkins.filter(checkin => checkin.scale === SCALE);

// =====================================================================
// Analysis
// =====================================================================

function average(scores) {
    const values = SKILLS.map(skill => scores[skill.id]).filter(value => typeof value === "number");
    if (values.length === 0) return 0;
    return values.reduce((sum, value) => sum + value, 0) / values.length;
}

// Returns every skill tied for the highest score
function strongestSkills(scores) {
    const top = Math.max(...SKILLS.map(skill => scores[skill.id] || 0));
    return SKILLS.filter(skill => scores[skill.id] === top);
}

// Returns every skill tied for the lowest score
function focusSkills(scores) {
    const low = Math.min(...SKILLS.map(skill => scores[skill.id] || 0));
    return SKILLS.filter(skill => scores[skill.id] === low);
}

const isBalanced = scores => strongestSkills(scores).length === SKILLS.length;
const names = skills => joinNames(skills.map(skill => skill.name));

function buildSummary(checkin) {
    let text = `Reflection Check-In (${formatDate(checkin.timestamp)})\n`;
    SKILLS.forEach(skill => {
        const score = checkin.scores[skill.id];
        text += `- ${skill.name}: ${score}/${checkin.scale} (${LEVELS[score] || ""})\n`;
    });
    if (isBalanced(checkin.scores)) {
        text += "All skills rated evenly\n";
    } else {
        text += `Strongest: ${names(strongestSkills(checkin.scores))}\n`;
        text += `Focus next: ${names(focusSkills(checkin.scores))}\n`;
    }
    if (checkin.reflection) text += `Reflection: ${checkin.reflection}\n`;
    if (checkin.goal) text += `Goal: ${checkin.goal}\n`;
    return text;
}

// =====================================================================
// The rating meters
// =====================================================================

// The student's current picks, e.g. { teamwork: 3 }. 0 means not rated.
const ratings = {};

function buildMeters() {
    $("skills").innerHTML = SKILLS.map(skill => `
    <div class="skill" data-skill="${skill.id}" style="${"--c: " + skillColor(skill.id)}">
      <div class="skill-info">
        <h3 id="${skill.id}-label">${skill.name}</h3>
        <p>${skill.hint}</p>
      </div>
      <div class="meter" role="group" aria-labelledby="${skill.id}-label">
        ${LEVELS.slice(1, SCALE + 1).map((level, i) => `
          <button type="button" class="step" data-level="${i + 1}"
                  aria-label="${i + 1} ${level}" aria-pressed="false">${i + 1}</button>`).join("")}
      </div>
      <p class="level-text" aria-live="polite">Not rated yet</p>
    </div>`).join("");

    // One click handler for all meters (event delegation)
    $("skills").addEventListener("click", event => {
        const step = event.target.closest(".step");
        if (!step) return;
        const skillBox = step.closest(".skill");
        const id = skillBox.dataset.skill;
        const level = Number(step.dataset.level);
        ratings[id] = ratings[id] === level ? 0 : level; // tap again to clear
        skillBox.classList.remove("missing");
        renderMeter(skillBox);
        updateProgress();
    });
}

function renderMeter(skillBox) {
    const picked = ratings[skillBox.dataset.skill] || 0;
    skillBox.querySelectorAll(".step").forEach(step => {
        const level = Number(step.dataset.level);
        step.classList.toggle("filled", level <= picked);
        step.classList.toggle("current", level === picked);
        step.setAttribute("aria-pressed", level === picked ? "true" : "false");
    });
    skillBox.classList.toggle("rated", picked > 0);
    skillBox.querySelector(".level-text").textContent =
        picked ? `${picked} · ${LEVELS[picked]}` : "Not rated yet";
}

function resetMeters() {
    SKILLS.forEach(skill => { ratings[skill.id] = 0; });
    document.querySelectorAll(".skill").forEach(renderMeter);
    updateProgress();
}

function updateProgress() {
    const rated = SKILLS.filter(skill => ratings[skill.id] > 0).length;
    $("progress").textContent = `${rated} of ${SKILLS.length} rated`;
}

// =====================================================================
// Results card (shown right after submitting)
// =====================================================================

function changeText(now, before) {
    if (before === undefined) return "<span></span>";
    const diff = now - before;
    if (diff > 0) return `<span class="change-up">▲ +${diff}</span>`;
    if (diff < 0) return `<span class="change-down">▼ ${diff}</span>`;
    return `<span class="muted">same</span>`;
}

function showResults(checkin, previous) {
    const balanced = isBalanced(checkin.scores);
    const strongest = strongestSkills(checkin.scores);
    const focus = focusSkills(checkin.scores);

    const rows = SKILLS.map(skill => {
        const score = checkin.scores[skill.id];
        const before = previous ? previous.scores[skill.id] : undefined;
        const barStyle = "width:" + (score / SCALE * 100) + "%; " + swatch(skill.id);
        return `
      <div class="skill-row">
        <span>${skill.name}</span>
        <div class="bar-track"><div class="bar-fill" style="${barStyle}"></div></div>
        <b>${score}</b>
        ${changeText(score, before)}
      </div>`;
    }).join("");

    let avgNote = "First check-in";
    if (previous) {
        const diff = average(checkin.scores) - average(previous.scores);
        avgNote = Math.abs(diff) < 0.05 ? "Same as last time" : `${diff > 0 ? "+" : ""}${diff.toFixed(1)} since last time`;
    }

    const title = balanced
        ? "Nice and balanced!"
        : `Great work — ${names(strongest)} ${strongest.length > 1 ? "are your strengths" : "is your strength"}`;

    $("results").innerHTML = `
    <h2>${title}</h2>
    <div class="highlights">
      <div class="highlight"><span>Strongest</span><b>${balanced ? "All even" : names(strongest)}</b></div>
      <div class="highlight"><span>Focus next time</span><b>${balanced ? "Pick one to stretch" : names(focus)}</b></div>
      <div class="highlight"><span>Average · ${avgNote}</span><b>${average(checkin.scores).toFixed(1)} / ${SCALE}</b></div>
    </div>
    ${rows}
    ${checkin.goal ? `<p class="goal"><b>Your goal:</b> ${escapeHTML(checkin.goal)}</p>` : ""}
    <div class="copy-row">
      <button type="button" class="primary" id="copy-summary">Copy for my teacher</button>
      <span id="copy-status" class="muted" aria-live="polite"></span>
    </div>`;
    $("results").hidden = false;

    $("copy-summary").addEventListener("click", async () => {
        try {
            await navigator.clipboard.writeText(buildSummary(checkin));
            $("copy-status").textContent = "Copied! Paste it into an email or your class page.";
        } catch (error) {
            $("copy-status").textContent = "Couldn't copy automatically. Please select and copy the text.";
        }
    });
}

// =====================================================================
// Growth chart (an SVG line chart drawn by hand, no library)
// =====================================================================

const chart = $("chart");
const tooltip = $("tooltip");

function drawChart() {
    const checkins = onCurrentScale(loadCheckins());
    const enough = checkins.length >= 2;
    $("chart-wrap").hidden = !enough;
    $("chart-note").textContent = enough
        ? `Your scores across ${checkins.length} check-ins. Hover or tap the chart for details.`
        : "Submit two check-ins to see your growth chart.";
    if (!enough) return;

    $("legend").innerHTML = SKILLS.map(skill =>
        `<span><i style="${swatch(skill.id)}"></i>${skill.name}</span>`).join("");

    const width = chart.clientWidth;
    const height = chart.clientHeight;
    if (!width) return;
    const pad = { left: 30, right: 14, top: 14, bottom: 30 };
    const x = i => pad.left + i * (width - pad.left - pad.right) / (checkins.length - 1);
    const y = score => pad.top + (SCALE - score) * (height - pad.top - pad.bottom) / (SCALE - 1);

    let svg = "";
    // horizontal grid lines and score labels
    for (let score = 1; score <= SCALE; score++) {
        svg += `<line x1="${pad.left}" x2="${width - pad.right}" y1="${y(score)}" y2="${y(score)}" class="grid"/>`;
        svg += `<text x="${pad.left - 10}" y="${y(score) + 4}" text-anchor="end" class="axis">${score}</text>`;
    }
    // date labels: first and last always, middle ones only if there's room
    const every = Math.ceil(checkins.length / Math.max(2, Math.floor(width / 90)));
    checkins.forEach((checkin, i) => {
        const isEnd = i === 0 || i === checkins.length - 1;
        if (!isEnd && i % every !== 0) return;
        const anchor = i === 0 ? "start" : i === checkins.length - 1 ? "end" : "middle";
        const label = new Date(checkin.timestamp).toLocaleDateString(undefined, { month: "short", day: "numeric" });
        svg += `<text x="${x(i)}" y="${height - 8}" text-anchor="${anchor}" class="axis">${escapeHTML(label)}</text>`;
    });
    // one line per skill. Lines are nudged a few pixels apart so equal
    // scores don't hide each other (the tooltip shows the exact numbers).
    SKILLS.forEach((skill, s) => {
        const nudge = (s - (SKILLS.length - 1) / 2) * 2.5;
        const points = checkins.map((checkin, i) => [x(i), y(checkin.scores[skill.id]) + nudge]);
        svg += `<polyline points="${points.map(p => p.join(",")).join(" ")}" fill="none"
              stroke="${skillColor(skill.id)}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`;
        points.forEach(p => {
            svg += `<circle cx="${p[0]}" cy="${p[1]}" r="4" fill="${skillColor(skill.id)}" stroke="var(--card)" stroke-width="2"/>`;
        });
    });
    // crosshair + invisible hit area for hover / tap
    svg += `<line id="crosshair" y1="${pad.top}" y2="${height - pad.bottom}" class="crosshair" visibility="hidden"/>`;
    svg += `<rect id="hit" x="0" y="0" width="${width}" height="${height}" fill="transparent"/>`;
    chart.innerHTML = svg;

    const hit = $("hit");
    const crosshair = $("crosshair");
    const showPoint = event => {
        const box = chart.getBoundingClientRect();
        const px = event.clientX - box.left;
        let nearest = 0;
        checkins.forEach((checkin, i) => {
            if (Math.abs(x(i) - px) < Math.abs(x(nearest) - px)) nearest = i;
        });
        const checkin = checkins[nearest];
        crosshair.setAttribute("x1", x(nearest));
        crosshair.setAttribute("x2", x(nearest));
        crosshair.setAttribute("visibility", "visible");
        tooltip.innerHTML = `<b>${escapeHTML(formatDate(checkin.timestamp))}</b>` +
            SKILLS.map(skill => `<i style="${swatch(skill.id)}"></i>${skill.name}: ${checkin.scores[skill.id]}`).join("<br>");
        tooltip.hidden = false;
        // keep the tooltip inside the chart
        const left = x(nearest) + 12 + tooltip.offsetWidth > width ? x(nearest) - 12 - tooltip.offsetWidth : x(nearest) + 12;
        tooltip.style.left = Math.max(0, left) + "px";
    };
    hit.addEventListener("pointermove", showPoint);
    hit.addEventListener("pointerdown", showPoint);
    hit.addEventListener("pointerleave", () => {
        tooltip.hidden = true;
        crosshair.setAttribute("visibility", "hidden");
    });
}

// Redraw the chart whenever its size changes (phone rotation, window resize)
const chartResizeObserver = new ResizeObserver(drawChart);
chartResizeObserver.observe(chart);

// =====================================================================
// History list
// =====================================================================

function showHistory() {
    const checkins = loadCheckins();
    if (checkins.length === 0) {
        $("history").innerHTML = '<p class="muted">No check-ins yet. Your past check-ins will show up here.</p>';
        $("clear-history").hidden = true;
        return;
    }
    $("clear-history").hidden = false;

    // newest first
    $("history").innerHTML = checkins.slice().reverse().map(checkin => {
        const balanced = isBalanced(checkin.scores);
        return `
      <div class="history-item">
        <div class="avg-badge" title="Average score">
          <div>${average(checkin.scores).toFixed(1)}<small>of ${checkin.scale}</small></div>
        </div>
        <div>
          <b>${escapeHTML(formatDate(checkin.timestamp))}</b>
          <span class="muted"> · ${balanced ? "all skills even" : "strongest: " + names(strongestSkills(checkin.scores))}</span>
          ${checkin.scale !== SCALE ? `<p class="muted">Older check-in on a 1–${checkin.scale} scale</p>` : ""}
          ${checkin.reflection ? `<p>${escapeHTML(checkin.reflection)}</p>` : ""}
          ${checkin.goal ? `<p class="muted">Goal: ${escapeHTML(checkin.goal)}</p>` : ""}
        </div>
        <button type="button" class="delete" data-id="${escapeHTML(checkin.id)}"
                aria-label="Delete check-in from ${escapeHTML(formatDate(checkin.timestamp))}">×</button>
      </div>`;
    }).join("");
}

// Delete one check-in (event delegation: one listener for every × button)
$("history").addEventListener("click", event => {
    const button = event.target.closest(".delete");
    if (!button) return;
    const remaining = loadCheckins().filter(checkin => checkin.id !== button.dataset.id);
    saveCheckins(remaining);
    showHistory();
    drawChart();
});

// Clear everything, with a two-tap confirmation instead of a pop-up
let clearArmed = false;
$("clear-history").addEventListener("click", () => {
    if (!clearArmed) {
        clearArmed = true;
        $("clear-history").textContent = "Tap again to clear all";
        setTimeout(() => {
            clearArmed = false;
            $("clear-history").textContent = "Clear all";
        }, 3000);
        return;
    }
    clearArmed = false;
    $("clear-history").textContent = "Clear all";
    saveCheckins([]);
    $("results").hidden = true;
    showHistory();
    drawChart();
});

// =====================================================================
// Submitting a check-in
// =====================================================================

$("checkin-form").addEventListener("submit", event => {
    event.preventDefault(); // stop the page from reloading

    // Make sure every skill was rated
    for (const skill of SKILLS) {
        if (!ratings[skill.id]) {
            $("form-error").textContent = `Please rate ${skill.name} before submitting.`;
            const skillBox = document.querySelector(`.skill[data-skill="${skill.id}"]`);
            skillBox.classList.add("missing");
            skillBox.querySelector(".step").focus();
            return;
        }
    }
    $("form-error").textContent = "";

    const scores = {};
    SKILLS.forEach(skill => { scores[skill.id] = ratings[skill.id]; });

    const checkin = {
        id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
        timestamp: new Date().toISOString(),
        scale: SCALE,
        scores: scores,
        reflection: $("reflection").value.trim(),
        goal: $("goal").value.trim()
    };

    const checkins = loadCheckins();
    const comparable = onCurrentScale(checkins);
    const previous = comparable[comparable.length - 1]; // last check-in on the same scale
    checkins.push(checkin);
    saveCheckins(checkins);

    showResults(checkin, previous);
    showHistory();
    drawChart();
    event.target.reset();
    resetMeters();
    $("results").scrollIntoView({ behavior: "smooth" });
});

// =====================================================================
// Start up
// =====================================================================
buildMeters();
resetMeters();
showHistory();
drawChart();