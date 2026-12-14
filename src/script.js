// The skills we ask about: the id matches data-skill in the HTML,
// and the color matches the CSS variable of the same name.
const SKILLS = [
    { id: "teamwork", name: "Teamwork" },
    { id: "communication", name: "Communication" },
    { id: "perseverance", name: "Perseverance" },
    { id: "curiosity", name: "Curiosity" },
    { id: "time-management", name: "Time Management" }
];
const LEVELS = ["", "Beginning", "Developing", "Proficient", "Advanced", "Expert"];
const STORAGE_KEY = "reflection-checkins";

// ---------- Build the 1–5 meter for each skill ----------
// ratings holds the student's current picks, e.g. { teamwork: 3 }
const ratings = {};

function renderMeter(skillBox) {
    const id = skillBox.dataset.skill;
    const picked = ratings[id] || 0;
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

document.querySelectorAll(".skill").forEach(skillBox => {
    const id = skillBox.dataset.skill;
    skillBox.style.setProperty("--c", `var(--${id})`); // this skill's color
    const meter = skillBox.querySelector(".meter");
    for (let level = 1; level <= 5; level++) {
        const step = document.createElement("button");
        step.type = "button";
        step.className = "step";
        step.dataset.level = level;
        step.textContent = level;
        step.setAttribute("aria-label", `${level} ${LEVELS[level]}`);
        step.addEventListener("click", () => {
            // tap the same level again to clear it
            ratings[id] = ratings[id] === level ? 0 : level;
            skillBox.classList.remove("missing");
            renderMeter(skillBox);
            updateProgress();
        });
        meter.appendChild(step);
    }
});

// Read a skill's score; returns null if nothing is picked yet
function getScore(id) {
    return ratings[id] ? ratings[id] : null;
}

// Clear every meter (used after submitting)
function resetMeters() {
    SKILLS.forEach(skill => { ratings[skill.id] = 0; });
    document.querySelectorAll(".skill").forEach(renderMeter);
}

// Update the "x of 5 rated" pill
function updateProgress() {
    const rated = SKILLS.filter(skill => getScore(skill.id) !== null).length;
    document.getElementById("progress").textContent = `${rated} of ${SKILLS.length} rated`;
}

// ---------- Saving and loading (localStorage keeps data in this browser) ----------
function loadCheckins() {
    try {
        return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
    } catch (error) {
        return []; // if storage is blocked or broken, start fresh
    }
}

function saveCheckins(checkins) {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(checkins));
    } catch (error) {
        // storage not available: the app still works, it just won't remember
    }
}

// Escape text before putting it into HTML, so a reflection like "<b>hi</b>"
// is shown as text and can't inject code (a basic XSS protection).
function escapeHTML(text) {
    return String(text)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

// ---------- Analysis ----------
function findStrongest(scores) {
    // the skill with the highest score (first one wins a tie)
    return SKILLS.reduce((best, skill) => scores[skill.id] > scores[best.id] ? skill : best);
}

function findFocus(scores) {
    // the skill with the lowest score
    return SKILLS.reduce((low, skill) => scores[skill.id] < scores[low.id] ? skill : low);
}

function average(scores) {
    const total = SKILLS.reduce((sum, skill) => sum + scores[skill.id], 0);
    return total / SKILLS.length;
}

function changeText(now, before) {
    if (before === undefined) return "<span></span>";
    const diff = now - before;
    if (diff > 0) return `<span class="change-up">▲ +${diff}</span>`;
    if (diff < 0) return `<span class="change-down">▼ ${diff}</span>`;
    return `<span class="muted">same</span>`;
}

function buildSummary(checkin) {
    const strongest = findStrongest(checkin.scores);
    const focus = findFocus(checkin.scores);
    let text = `Reflection Check-In (${checkin.date})\n`;
    SKILLS.forEach(skill => {
        const score = checkin.scores[skill.id];
        text += `- ${skill.name}: ${score} (${LEVELS[score]})\n`;
    });
    text += `Strongest skill: ${strongest.name}\n`;
    text += `Skill to focus on: ${focus.name}\n`;
    if (checkin.reflection) text += `Reflection: ${checkin.reflection}\n`;
    if (checkin.goal) text += `Goal: ${checkin.goal}\n`;
    return text;
}

// ---------- Showing results ----------
function showResults(checkin, previous) {
    const strongest = findStrongest(checkin.scores);
    const focus = findFocus(checkin.scores);
    const even = strongest.id === focus.id;
    const results = document.getElementById("results");

    let rows = "";
    SKILLS.forEach(skill => {
        const score = checkin.scores[skill.id];
        const before = previous ? previous.scores[skill.id] : undefined;
        const barStyle = "width:" + (score * 20) + "%; background: var(--" + skill.id + ")";
        rows += `
      <div class="skill-row">
        <span>${skill.name}</span>
        <div class="bar-track"><div class="bar-fill" style="${barStyle}"></div></div>
        <b>${score}</b>
        ${changeText(score, before)}
      </div>`;
    });

    let avgNote = "First check-in";
    if (previous) {
        const diff = average(checkin.scores) - average(previous.scores);
        avgNote = diff === 0 ? "Same as last time" : `${diff > 0 ? "+" : ""}${diff.toFixed(1)} since last time`;
    }

    results.innerHTML = `
    <h2>${even ? "Nice and balanced!" : `Great work — ${strongest.name} is your strength`}</h2>
    <div class="highlights">
      <div class="highlight"><span>Strongest skill</span><b>${even ? "All even" : strongest.name}</b></div>
      <div class="highlight"><span>Focus next time</span><b>${even ? "Pick one to stretch" : focus.name}</b></div>
      <div class="highlight"><span>Average · ${avgNote}</span><b>${average(checkin.scores).toFixed(1)} / 5</b></div>
    </div>
    ${rows}
    ${checkin.goal ? `<p class="goal"><b>Your goal:</b> ${escapeHTML(checkin.goal)}</p>` : ""}
    <div class="copy-row">
      <button type="button" class="primary" id="copy-summary">Copy for my teacher</button>
      <span id="copy-status" class="muted" aria-live="polite"></span>
    </div>
  `;
    results.hidden = false;

    document.getElementById("copy-summary").addEventListener("click", async () => {
        const status = document.getElementById("copy-status");
        try {
            await navigator.clipboard.writeText(buildSummary(checkin));
            status.textContent = "Copied! Paste it into an email or your class page.";
        } catch (error) {
            status.textContent = "Couldn't copy automatically. Please select and copy the text.";
        }
    });
}

function showHistory() {
    const checkins = loadCheckins();
    const history = document.getElementById("history");
    if (checkins.length === 0) {
        history.innerHTML = '<p class="muted">No check-ins yet. Your past check-ins will show up here.</p>';
        return;
    }
    // newest first
    history.innerHTML = checkins.slice().reverse().map(checkin => `
    <div class="history-item">
      <div class="avg-badge" title="Average score">${average(checkin.scores).toFixed(1)}</div>
      <div>
        <b>${escapeHTML(checkin.date)}</b>
        <span class="muted"> · strongest: ${findStrongest(checkin.scores).name}</span>
        ${checkin.reflection ? `<p>${escapeHTML(checkin.reflection)}</p>` : ""}
        ${checkin.goal ? `<p class="muted">Goal: ${escapeHTML(checkin.goal)}</p>` : ""}
      </div>
    </div>
  `).join("");
}

// ---------- Form submit ----------
document.getElementById("checkin-form").addEventListener("submit", event => {
    event.preventDefault(); // stop the page from reloading
    const error = document.getElementById("form-error");

    // Read each score; make sure every skill was rated
    const scores = {};
    for (const skill of SKILLS) {
        const score = getScore(skill.id);
        if (score === null) {
            error.textContent = `Please rate ${skill.name} before submitting.`;
            const skillBox = document.querySelector(`.skill[data-skill="${skill.id}"]`);
            skillBox.classList.add("missing");
            skillBox.querySelector(".step").focus();
            return;
        }
        scores[skill.id] = score;
    }
    error.textContent = "";

    const checkin = {
        date: new Date().toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" }),
        scores: scores,
        reflection: document.getElementById("reflection").value.trim(),
        goal: document.getElementById("goal").value.trim()
    };

    const checkins = loadCheckins();
    const previous = checkins[checkins.length - 1]; // the last check-in, if any
    checkins.push(checkin);
    saveCheckins(checkins);

    showResults(checkin, previous);
    showHistory();
    event.target.reset();
    resetMeters();
    updateProgress();
    document.getElementById("results").scrollIntoView({ behavior: "smooth" });
});

// ---------- Clear history ----------
document.getElementById("clear-history").addEventListener("click", () => {
    saveCheckins([]);
    showHistory();
    document.getElementById("results").hidden = true;
});

// Show any saved check-ins when the page first loads
showHistory();