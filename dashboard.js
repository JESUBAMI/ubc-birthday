const monthMap = {
    January: 0,
    February: 1,
    March: 2,
    April: 3,
    May: 4,
    June: 5,
    July: 6,
    August: 7,
    September: 8,
    October: 9,
    November: 10,
    December: 11
};

function getBirthdaySortValue(entry) {
    return (monthMap[entry.month] ?? 0) * 100 + (Number(entry.day) || 1);
}

function compareEntries(a, b) {
    const statusWeight = { pending: 0, approved: 1 };
    const statusCompare = (statusWeight[a.status] ?? 99) - (statusWeight[b.status] ?? 99);
    return statusCompare || getBirthdaySortValue(a) - getBirthdaySortValue(b);
}

function getThisWeekEntries(entries) {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    start.setDate(start.getDate() - start.getDay());
    const end = new Date(start);
    end.setDate(end.getDate() + 7);

    return entries.filter(entry => {
        if (entry.status !== "approved") return false;
        const birthday = new Date(
            start.getFullYear(),
            monthMap[entry.month] ?? 0,
            Number(entry.day) || 1
        );
        if (birthday < start) birthday.setFullYear(start.getFullYear() + 1);
        return birthday >= start && birthday < end;
    });
}

function updateBulletin(entries) {
    // The bulletin is printed on Sunday and covers Sunday to Saturday of the coming week.
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const start = new Date(today);
    start.setDate(start.getDate() + (7 - start.getDay()));
    const end = new Date(start);
    end.setDate(end.getDate() + 7);
    const last = new Date(end);
    last.setDate(last.getDate() - 1);
    const format = date => date.toLocaleDateString("en-GB", { day: "numeric", month: "long" });

    const items = [];
    entries.forEach(entry => {
        if (entry.status !== "approved") return;
        const month = monthMap[entry.month];
        const day = Number(entry.day);
        if (month === undefined || !day) return;
        const date = new Date(start.getFullYear(), month, day);
        if (date < start) date.setFullYear(start.getFullYear() + 1);
        if (date >= start && date < end) items.push({ date: date, name: entry.fullName });
    });
    items.sort((a, b) => a.date - b.date);

    document.getElementById("bulletinRange").textContent =
        "For the bulletin of " + format(start) + " (covers " + format(start) + " to " + format(last) + ")";
    document.getElementById("bulletinText").textContent = items.length
        ? items.map(item => item.name + " – " + format(item.date)).join("\n")
        : "No approved birthdays for this bulletin yet.";
    saveBulletinCopy();
}

// ---- Saved copy: lets the secretary still read the last list when there is no internet ----
const SAVED_KEY = "ubcSavedBulletin";

function saveBulletinCopy() {
    try {
        window.localStorage.setItem(SAVED_KEY, JSON.stringify({
            range: document.getElementById("bulletinRange").textContent,
            text: document.getElementById("bulletinText").textContent,
            savedAt: Date.now()
        }));
    } catch (error) { /* storage unavailable: no saved copy */ }
}

function showSavedCopy(reason) {
    let saved = null;
    try { saved = JSON.parse(window.localStorage.getItem(SAVED_KEY) || "null"); } catch (error) { saved = null; }
    if (!saved || !saved.text) return false;

    const when = new Date(saved.savedAt).toLocaleString("en-GB", {
        day: "numeric", month: "short", hour: "numeric", minute: "2-digit", hour12: true
    });
    document.getElementById("bulletinRange").textContent = saved.range;
    document.getElementById("bulletinText").textContent = saved.text;
    ["totalRecords", "approvedCount", "pendingCount", "thisWeekCount"].forEach(function (id) {
        document.getElementById(id).textContent = "—";
    });
    document.getElementById("approveAll").disabled = true;
    document.getElementById("spotlightName").textContent = "Offline";
    document.getElementById("spotlightDate").textContent = "Connect to the internet and press Refresh";
    document.getElementById("spotlightUnit").textContent = "—";

    const message = document.getElementById("dashboardMessage");
    message.textContent = reason + " Showing the list saved on " + when + ". Press Refresh when the internet is back.";
    message.className = "dashboard-message";
    return true;
}

function updateStats(entries) {
    document.getElementById("totalRecords").textContent = String(entries.length);
    document.getElementById("approvedCount").textContent = String(
        entries.filter(entry => entry.status === "approved").length
    );
    const pendingTotal = entries.filter(entry => entry.status === "pending").length;
    document.getElementById("pendingCount").textContent = String(pendingTotal);

    const approveAll = document.getElementById("approveAll");
    approveAll.textContent = pendingTotal ? "Approve all (" + pendingTotal + ")" : "Nothing to approve";
    approveAll.disabled = !pendingTotal;

    document.getElementById("thisWeekCount").textContent = String(getThisWeekEntries(entries).length);
}

function updateSpotlight(entries) {
    const spotlightEntries = getThisWeekEntries(entries)
        .sort((a, b) => getBirthdaySortValue(a) - getBirthdaySortValue(b));

    if (!spotlightEntries.length) {
        document.getElementById("spotlightName").textContent = "No approved birthdays this week";
        document.getElementById("spotlightDate").textContent = "Approved members with birthdays this week appear here";
        document.getElementById("spotlightUnit").textContent = "—";
        return;
    }

    document.getElementById("spotlightName").textContent =
        spotlightEntries.map(entry => entry.fullName).join(", ");
    document.getElementById("spotlightDate").textContent =
        spotlightEntries.map(entry => `${entry.month} ${entry.day}`).join(" · ");
    document.getElementById("spotlightUnit").textContent =
        spotlightEntries.map(entry => entry.unit || "General Member").join(" · ");
}

function formatSubmittedDate(value) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "—";
    return date.toLocaleDateString("en", { year: "numeric", month: "short", day: "numeric" });
}

function addCell(row, text, className) {
    const cell = document.createElement("span");
    cell.textContent = text;
    if (className) cell.className = className;
    row.appendChild(cell);
    return cell;
}

function addActionButton(container, label, action, entryId, className) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = label;
    button.className = `action-btn ${className}`;
    button.dataset.action = action;
    button.dataset.id = entryId;
    container.appendChild(button);
}

function renderTable(entries) {
    const tableBody = document.getElementById("entriesTableBody");
    const emptyState = document.getElementById("emptyState");
    tableBody.replaceChildren();
    emptyState.style.display = entries.length ? "none" : "block";

    entries.slice().sort(compareEntries).forEach(entry => {
        const row = document.createElement("div");
        row.className = "row";
        addCell(row, entry.fullName, "name-cell");
        addCell(row, entry.month);
        addCell(row, String(entry.day));
        addCell(row, entry.phone || "—");
        addCell(row, entry.unit || "Not specified");

        const statusCell = document.createElement("span");
        statusCell.className = "status-wrap";
        const badge = document.createElement("span");
        badge.className = `badge ${entry.status}`;
        badge.textContent = entry.status;
        statusCell.appendChild(badge);
        row.appendChild(statusCell);

        addCell(row, formatSubmittedDate(entry.createdAt));
        const actions = document.createElement("span");
        actions.className = "actions";
        if (entry.status !== "approved") {
            addActionButton(actions, "Approve", "approved", entry.id, "approve");
        }
        addActionButton(actions, "Delete", "delete", entry.id, "delete");
        row.appendChild(actions);
        tableBody.appendChild(row);
    });
}

let allEntries = [];
const MAX_ROWS = 200;

// ---- Search and filter (shows at most MAX_ROWS rows so a big list stays fast) ----
function applyFilters() {
    const text = document.getElementById("searchBox").value.trim().toLowerCase();
    const month = document.getElementById("monthFilter").value;
    const matches = allEntries.filter(function (entry) {
        if (month && entry.month !== month) return false;
        if (!text) return true;
        return [entry.fullName, entry.unit, entry.phone].join(" ").toLowerCase().indexOf(text) !== -1;
    }).sort(compareEntries);

    renderTable(matches.slice(0, MAX_ROWS));

    const emptyState = document.getElementById("emptyState");
    if (!matches.length && allEntries.length) emptyState.textContent = "No names match your search.";
    else emptyState.textContent = "No names yet. When members register, they will appear here.";
    emptyState.style.display = matches.length ? "none" : "block";

    document.getElementById("resultNote").textContent = matches.length > MAX_ROWS
        ? "Showing the first " + MAX_ROWS + " of " + matches.length + " names. Type a name or pick a month to narrow the list."
        : "";
}

// ---- Today's celebrants with a ready WhatsApp wish ----
function whatsappNumber(phone) {
    let digits = String(phone || "").replace(/\D/g, "");
    if (digits.length === 11 && digits[0] === "0") digits = "234" + digits.slice(1);
    return digits.length >= 10 ? digits : "";
}

function firstNameOf(fullName) {
    const parts = String(fullName).trim().split(/\s+/);
    let pick = parts[0];
    if (parts.length > 1 && pick === pick.toUpperCase()) pick = parts[1];
    return pick.charAt(0).toUpperCase() + pick.slice(1).toLowerCase();
}

function updateToday(entries) {
    const now = new Date();
    const month = Object.keys(monthMap)[now.getMonth()];
    const celebrants = entries.filter(function (entry) {
        return entry.status === "approved" && entry.month === month && Number(entry.day) === now.getDate();
    });
    const panel = document.getElementById("todayPanel");
    const list = document.getElementById("todayList");
    list.replaceChildren();
    panel.hidden = celebrants.length === 0;

    celebrants.forEach(function (entry) {
        const row = document.createElement("div");
        row.className = "today-row";
        const name = document.createElement("span");
        name.className = "today-name";
        name.textContent = entry.fullName + (entry.unit ? " · " + entry.unit : "");
        row.appendChild(name);

        const number = whatsappNumber(entry.phone);
        if (number) {
            const wish = "Happy birthday, " + firstNameOf(entry.fullName) + "! 🎂 Everyone at University Baptist Church, " +
                "Ogbomoso is celebrating you today. May God bless you with good health, joy and many more years of grace.";
            const link = document.createElement("a");
            link.className = "wish-btn";
            link.href = "https://wa.me/" + number + "?text=" + encodeURIComponent(wish);
            link.target = "_blank";
            link.rel = "noopener noreferrer";
            link.textContent = "Send wish on WhatsApp";
            row.appendChild(link);
        } else {
            const none = document.createElement("span");
            none.className = "muted";
            none.textContent = "No phone number";
            row.appendChild(none);
        }
        list.appendChild(row);
    });
}

document.getElementById("monthFilter").addEventListener("change", applyFilters);
let searchTimer;
document.getElementById("searchBox").addEventListener("input", function () {
    window.clearTimeout(searchTimer);
    searchTimer = window.setTimeout(applyFilters, 150);
});

async function loadDashboard() {
    const message = document.getElementById("dashboardMessage");

    if (!navigator.onLine && showSavedCopy("You are offline.")) return;

    message.textContent = "Loading records from Google Sheets...";
    message.className = "dashboard-message";

    try {
        const entries = await window.ChurchBirthdayApi.listEntries();
        updateStats(entries);
        updateSpotlight(entries);
        updateBulletin(entries);
        allEntries = entries;
        applyFilters();
        updateToday(entries);
        if (window.renderCalendar) window.renderCalendar(entries);
        message.textContent = "";
    } catch (error) {
        const unreachable = !navigator.onLine || /did not respond/i.test(error.message);
        if (unreachable && showSavedCopy("Could not reach the server.")) return;

        document.getElementById("totalRecords").textContent = "—";
        document.getElementById("approvedCount").textContent = "—";
        document.getElementById("pendingCount").textContent = "—";
        document.getElementById("thisWeekCount").textContent = "—";
        document.getElementById("spotlightName").textContent = "Registry unavailable";
        document.getElementById("spotlightDate").textContent = "Connect the deployed Google Sheet to load records";
        document.getElementById("spotlightUnit").textContent = "—";
        document.getElementById("bulletinText").textContent = "Unavailable until the registry loads.";
        message.textContent = error.message;
        message.className = "dashboard-message error";
    }
}

document.addEventListener("click", async function (event) {
    const button = event.target.closest("button[data-action]");
    if (!button) return;

    const action = button.dataset.action;
    const id = button.dataset.id;
    if (!id) return;

    if (action === "delete" && !window.confirm("Delete this birthday record permanently?")) {
        return;
    }

    const message = document.getElementById("dashboardMessage");
    button.disabled = true;
    message.textContent = "Saving...";
    message.className = "dashboard-message";

    try {
        const adminKey = window.ChurchBirthdayApi.getSecretaryKey();
        await window.ChurchBirthdayApi.post({
            action: action === "delete" ? "delete" : "status",
            id: id,
            status: action,
            adminKey: adminKey
        });
        await loadDashboard();
    } catch (error) {
        message.textContent = error.message;
        message.className = "dashboard-message error";
        button.disabled = false;
    }
});

document.getElementById("refreshEntries").addEventListener("click", loadDashboard);
window.addEventListener("DOMContentLoaded", loadDashboard);

document.getElementById("copyBulletin").addEventListener("click", async function () {
    const button = this;
    try {
        await navigator.clipboard.writeText(document.getElementById("bulletinText").textContent);
        button.textContent = "Copied!";
    } catch (error) {
        button.textContent = "Select the text and press Ctrl+C";
    }
    window.setTimeout(function () { button.textContent = "Copy list"; }, 2500);
});
document.getElementById("approveAll").addEventListener("click", async function () {
    const button = this;
    const message = document.getElementById("dashboardMessage");
    if (!window.confirm("Approve all new names? Approved names can appear in the bulletin list.")) return;

    button.disabled = true;
    message.textContent = "Approving...";
    message.className = "dashboard-message";

    try {
        await window.ChurchBirthdayApi.post({
            action: "approveAll",
            adminKey: window.ChurchBirthdayApi.getSecretaryKey()
        });
        await loadDashboard();
    } catch (error) {
        message.textContent = error.message;
        message.className = "dashboard-message error";
        button.disabled = false;
    }
});

document.getElementById("lockDashboard").addEventListener("click", function () {
    window.ChurchBirthdayApi.lock();
    window.location.reload();
});

document.getElementById("downloadBulletin").addEventListener("click", function () {
    const text = document.getElementById("bulletinRange").textContent + "\n\n" +
        document.getElementById("bulletinText").textContent + "\n";
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
    link.download = "UBC-birthday-list.txt";
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(function () { URL.revokeObjectURL(link.href); }, 1000);
});

document.getElementById("printBulletin").addEventListener("click", function () {
    window.print();
});

// When the internet comes back, load the newest list by itself.
window.addEventListener("online", loadDashboard);

// Lets the dashboard open even with no internet, after it has been opened online once.
if ("serviceWorker" in navigator) {
    window.addEventListener("load", function () {
        navigator.serviceWorker.register("sw.js").catch(function () { /* works normally without it */ });
    });
}