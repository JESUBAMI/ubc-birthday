// Turns the birthday form into three friendly steps with tap-to-pick month and day.
(function () {
    const form = document.getElementById("birthdayForm");
    const steps = Array.prototype.slice.call(form.querySelectorAll(".step"));
    const back = document.getElementById("backBtn");
    const next = document.getElementById("nextBtn");
    const send = form.querySelector("button[type='submit']");
    const bar = document.getElementById("progressBar");
    const label = document.getElementById("stepLabel");
    const monthSelect = document.getElementById("month");
    const dayInput = document.getElementById("day");
    const monthGrid = document.getElementById("monthGrid");
    const dayGrid = document.getElementById("dayGrid");
    const dayPrompt = document.getElementById("dayPrompt");
    const MONTHS = ["January", "February", "March", "April", "May", "June", "July",
        "August", "September", "October", "November", "December"];
    const DAYS = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    let current = 0;

    // Wakes the server up while the member is still filling in the form, so Send is quicker.
    let lastPing = 0;
    function warmUp() {
        if (Date.now() - lastPing < 30000) return;
        lastPing = Date.now();
        try {
            window.ChurchBirthdayApi.post({ action: "ping" }).catch(function () { /* silent */ });
        } catch (error) { /* not connected: nothing to warm up */ }
    }

    function show(index, keepMessage) {
        if (index >= 1) warmUp();
        current = index;
        steps.forEach(function (step, i) { step.hidden = i !== index; });
        bar.style.width = ((index + 1) / steps.length * 100) + "%";
        label.textContent = "Step " + (index + 1) + " of " + steps.length;
        back.hidden = index === 0;
        next.hidden = index === steps.length - 1;
        send.hidden = index !== steps.length - 1;
        if (!keepMessage) setMessage("", "");
    }

    function mark(grid, value) {
        Array.prototype.forEach.call(grid.children, function (chip) {
            chip.classList.toggle("selected", chip.dataset.value === String(value));
        });
    }

    function buildDays() {
        const index = MONTHS.indexOf(monthSelect.value);
        dayGrid.innerHTML = "";
        dayGrid.hidden = dayPrompt.hidden = index === -1;
        if (index === -1) return;
        if (Number(dayInput.value) > DAYS[index]) dayInput.value = "";
        for (let d = 1; d <= DAYS[index]; d++) {
            const chip = document.createElement("button");
            chip.type = "button";
            chip.className = "chip";
            chip.textContent = d;
            chip.dataset.value = d;
            dayGrid.appendChild(chip);
        }
        mark(dayGrid, dayInput.value);
    }

    MONTHS.forEach(function (name) {
        const chip = document.createElement("button");
        chip.type = "button";
        chip.className = "chip";
        chip.textContent = name.slice(0, 3);
        chip.dataset.value = name;
        chip.setAttribute("aria-label", name);
        monthGrid.appendChild(chip);
    });

    monthGrid.addEventListener("click", function (event) {
        const chip = event.target.closest(".chip");
        if (!chip) return;
        monthSelect.value = chip.dataset.value;
        mark(monthGrid, chip.dataset.value);
        buildDays();
        dayGrid.scrollIntoView({ behavior: "smooth", block: "nearest" });
    });

    dayGrid.addEventListener("click", function (event) {
        const chip = event.target.closest(".chip");
        if (!chip) return;
        dayInput.value = chip.dataset.value;
        mark(dayGrid, chip.dataset.value);
        window.setTimeout(function () { next.click(); }, 250);
    });

    next.addEventListener("click", function () {
        if (current === 0 && !document.getElementById("fullName").value.trim()) {
            setMessage("Please enter your full name.", "error");
            return;
        }
        if (current === 1 && (!monthSelect.value || !dayInput.value)) {
            setMessage(monthSelect.value ? "Please tap your birthday day." : "Please tap your birth month.", "error");
            return;
        }
        show(current + 1);
    });

    back.addEventListener("click", function () { show(current - 1); });

    // Enter moves to the next step instead of sending too early.
    form.addEventListener("keydown", function (event) {
        if (event.key === "Enter" && event.target.tagName === "INPUT" && current < steps.length - 1) {
            event.preventDefault();
            next.click();
        }
    });

    // After a successful send, a duplicate, or Back: start again from step 1.
    form.addEventListener("reset", function () {
        window.setTimeout(function () {
            mark(monthGrid, "");
            buildDays();
            show(0, true);
        }, 0);
    });

    show(0);
})();