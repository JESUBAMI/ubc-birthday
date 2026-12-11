// Birthday calendar and "birthdays per month" chart for the secretary dashboard.
(function () {
    const MONTHS = ["January", "February", "March", "April", "May", "June", "July",
        "August", "September", "October", "November", "December"];
    const DAYS_IN = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    let birthdays = [];
    let viewMonth = new Date().getMonth();

    function namesOn(month, day) {
        return birthdays.filter(function (e) {
            return e.month === MONTHS[month] && Number(e.day) === day;
        });
    }

    function drawCalendar() {
        const grid = document.getElementById("calGrid");
        const detail = document.getElementById("calDetail");
        const now = new Date();
        document.getElementById("calTitle").textContent = MONTHS[viewMonth];
        detail.textContent = "Tap a day with a dot to see who is celebrating.";
        grid.replaceChildren();

        ["S", "M", "T", "W", "T", "F", "S"].forEach(function (letter) {
            const head = document.createElement("span");
            head.className = "cal-dow";
            head.textContent = letter;
            grid.appendChild(head);
        });
        const offset = new Date(now.getFullYear(), viewMonth, 1).getDay();
        for (let i = 0; i < offset; i++) grid.appendChild(document.createElement("span"));

        for (let day = 1; day <= DAYS_IN[viewMonth]; day++) {
            const people = namesOn(viewMonth, day);
            const cell = document.createElement("button");
            cell.type = "button";
            cell.className = "cal-day" + (people.length ? " has" : "") +
                (viewMonth === now.getMonth() && day === now.getDate() ? " today" : "");
            cell.textContent = day;
            if (people.length) {
                const count = document.createElement("small");
                count.textContent = people.length;
                cell.appendChild(count);
                cell.addEventListener("click", function () {
                    detail.textContent = day + " " + MONTHS[viewMonth] + ": " + people.map(function (p) {
                        return p.fullName + (p.unit ? " (" + p.unit + ")" : "");
                    }).join(", ");
                });
            } else {
                cell.disabled = true;
            }
            grid.appendChild(cell);
        }
    }

    function drawChart() {
        const chart = document.getElementById("monthChart");
        const counts = MONTHS.map(function (name) {
            return birthdays.filter(function (e) { return e.month === name; }).length;
        });
        const max = Math.max.apply(null, counts.concat([1]));
        chart.replaceChildren();
        counts.forEach(function (count, index) {
            const col = document.createElement("div");
            col.className = "bar-col";
            const value = document.createElement("span");
            value.className = "bar-value";
            value.textContent = count;
            const bar = document.createElement("div");
            bar.className = "bar" + (index === new Date().getMonth() ? " now" : "");
            bar.style.height = Math.max(count / max * 100, count ? 4 : 1) + "%";
            const label = document.createElement("span");
            label.className = "bar-label";
            label.textContent = MONTHS[index].slice(0, 3);
            col.appendChild(value);
            col.appendChild(bar);
            col.appendChild(label);
            chart.appendChild(col);
        });
    }

    window.renderCalendar = function (entries) {
        birthdays = entries.filter(function (e) { return e.status === "approved"; });
        drawCalendar();
        drawChart();
    };

    document.getElementById("calPrev").addEventListener("click", function () {
        viewMonth = (viewMonth + 11) % 12;
        drawCalendar();
    });
    document.getElementById("calNext").addEventListener("click", function () {
        viewMonth = (viewMonth + 1) % 12;
        drawCalendar();
    });
})();