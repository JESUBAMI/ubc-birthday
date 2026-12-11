const params = new URLSearchParams(window.location.search);
const name = params.get("name");
const message = document.getElementById("thankYouMessage");

if (name) {
    message.textContent = "Thank you, " + name + ". Your birthday registration has been received and will be shared in our weekly bulletin.";
}

const shareLink = document.getElementById("shareWhatsApp");
const siteUrl = window.location.origin + window.location.pathname.replace(/[^/]*$/, "");
const shareText = "Good day! University Baptist Church, Ogbomoso now has an online birthday registry. " +
    "Add your birthday here so the church can celebrate you in the weekly bulletin: " + siteUrl;

shareLink.href = "https://wa.me/?text=" + encodeURIComponent(shareText);

// ---- Birthday countdown and calendar ----
const MONTHS = ["January", "February", "March", "April", "May", "June", "July",
    "August", "September", "October", "November", "December"];
const monthIndex = MONTHS.indexOf(params.get("m"));
const dayNumber = Number(params.get("d"));

if (monthIndex > -1 && dayNumber > 0 && dayNumber <= 31) {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const next = new Date(today.getFullYear(), monthIndex, dayNumber);
    if (next < today) next.setFullYear(today.getFullYear() + 1);
    const days = Math.round((next - today) / 86400000);
    const countdown = document.getElementById("countdown");
    countdown.textContent = days === 0 ? "Today is your birthday. Happy birthday! 🎉"
        : days === 1 ? "Your birthday is tomorrow! 🎂"
            : "Your birthday is in " + days + " days 🎂";
    countdown.hidden = false;

    const calendarButton = document.getElementById("addCalendar");
    calendarButton.hidden = false;
    calendarButton.addEventListener("click", function () {
        const pad = function (n) { return String(n).padStart(2, "0"); };
        const date = next.getFullYear() + pad(next.getMonth() + 1) + pad(next.getDate());
        const stamp = new Date().toISOString().replace(/[-:]|\.\d{3}/g, "");
        const ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//UBC Birthday Registry//EN", "BEGIN:VEVENT",
            "UID:ubc-birthday-" + date + "@ubc", "DTSTAMP:" + stamp, "DTSTART;VALUE=DATE:" + date,
            "RRULE:FREQ=YEARLY", "SUMMARY:My Birthday 🎂", "END:VEVENT", "END:VCALENDAR"].join("\r\n");
        const link = document.createElement("a");
        link.href = URL.createObjectURL(new Blob([ics], { type: "text/calendar;charset=utf-8" }));
        link.download = "my-birthday.ics";
        document.body.appendChild(link);
        link.click();
        link.remove();
    });
}

// ---- Confetti ----
(function () {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const canvas = document.getElementById("confetti");
    const ctx = canvas.getContext("2d");
    const colors = ["#d4af67", "#f5e8c8", "#112d4e", "#ffffff", "#e07a5f"];
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    const pieces = [];
    for (let i = 0; i < 110; i++) {
        pieces.push({
            x: Math.random() * canvas.width, y: -20 - Math.random() * canvas.height * 0.6,
            size: 6 + Math.random() * 6, speed: 2 + Math.random() * 3.5, drift: Math.random() * 2 - 1,
            spin: Math.random() * Math.PI, color: colors[i % colors.length]
        });
    }
    const end = Date.now() + 4500;
    (function frame() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        pieces.forEach(function (p) {
            p.y += p.speed; p.x += p.drift; p.spin += 0.08;
            ctx.save();
            ctx.translate(p.x, p.y);
            ctx.rotate(p.spin);
            ctx.fillStyle = p.color;
            ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
            ctx.restore();
        });
        if (Date.now() < end) window.requestAnimationFrame(frame);
        else ctx.clearRect(0, 0, canvas.width, canvas.height);
    })();
})();