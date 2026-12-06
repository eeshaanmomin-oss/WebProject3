"use strict";

const uhEmailPattern = /^[A-Z0-9._%+-]+@cougarnet\.uh\.edu$/i;

function showFormMessage(element, message, type) {
    if (!element) return;
    element.textContent = message;
    element.classList.remove("is-success", "is-pending");
    if (type) element.classList.add(`is-${type}`);
}

function setFormBusy(form, busy, label) {
    const button = form.querySelector('button[type="submit"]');
    if (!button) return;

    if (busy) {
        button.dataset.originalLabel = button.innerHTML;
        button.disabled = true;
        button.textContent = label;
    } else {
        button.disabled = false;
        if (button.dataset.originalLabel) {
            button.innerHTML = button.dataset.originalLabel;
            delete button.dataset.originalLabel;
        }
    }
}

function apiUrl(path) {
    if (window.location.protocol === "http:" || window.location.protocol === "https:") {
        const localHost = window.location.hostname === "localhost" ||
            window.location.hostname === "127.0.0.1";
        if (localHost && window.location.port !== "3000") {
            return `http://localhost:3000${path}`;
        }
    }
    return path;
}

async function submitRequest(url, values) {
    if (window.location.protocol === "file:") {
        throw new Error("This page is open as a local file and cannot submit forms. Run npm start in the project folder, then open http://localhost:3000.");
    }

    let response;
    try {
        response = await fetch(apiUrl(url), {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(values),
            cache: "no-store"
        });
    } catch (error) {
        console.error(`Unable to connect to ${url}:`, error);
        throw new Error("We couldn’t connect to the student center server. Start the website with npm start and try again.");
    }

    let result;
    try {
        const contentType = response.headers.get("content-type") || "";
        if (!contentType.toLowerCase().includes("application/json")) {
            const responseBody = await response.text();
            console.error(`Expected JSON from ${url}, received ${contentType || "an unknown content type"}:`, responseBody.slice(0, 200));
            throw new Error("The form server returned a webpage instead of an API response. Run npm start in the project folder, then open http://localhost:3000 and try again.");
        }
        result = await response.json();
    } catch (error) {
        if (error instanceof Error && error.message.startsWith("The form server returned")) {
            throw error;
        }
        console.error(`The server returned an unreadable response for ${url}:`, error);
        throw new Error("The form server returned an unreadable response. Restart it with npm start and try again.");
    }

    if (!response.ok) {
        throw new Error(result.message || "Your request couldn’t be completed. Please try again.");
    }

    if (!result || typeof result.message !== "string") {
        throw new Error("The server returned an unexpected response. Please try again later.");
    }

    return result.message;
}

const menuButton = document.querySelector(".menu-toggle");
const navigation = document.querySelector(".main-nav");

if (menuButton && navigation) {
    menuButton.addEventListener("click", function () {
        const isOpen = menuButton.getAttribute("aria-expanded") === "true";
        menuButton.setAttribute("aria-expanded", String(!isOpen));
        menuButton.setAttribute("aria-label", isOpen ? "Open navigation menu" : "Close navigation menu");
        navigation.classList.toggle("is-open", !isOpen);
    });

    navigation.addEventListener("click", function (event) {
        if (event.target.closest("a")) {
            menuButton.setAttribute("aria-expanded", "false");
            menuButton.setAttribute("aria-label", "Open navigation menu");
            navigation.classList.remove("is-open");
        }
    });
}

document.querySelectorAll(".faq-question").forEach(function (question) {
    question.setAttribute("aria-expanded", "false");
    question.addEventListener("click", function () {
        const item = question.closest(".faq-item");
        const isOpen = item.classList.toggle("open");
        question.setAttribute("aria-expanded", String(isOpen));
        const icon = question.querySelector(".faq-icon");
        if (icon) icon.textContent = isOpen ? "−" : "+";
    });
});

const bookingForm = document.getElementById("bookingForm");
if (bookingForm) {
    const dateInput = document.getElementById("date");
    const roomInput = document.getElementById("room");
    const startTimeInput = document.getElementById("startTime");
    const endTimeInput = document.getElementById("endTime");
    
    const message = document.getElementById("bookingMessage");
    const availabilityMessage = document.getElementById("availabilityStatus");
    let availabilityRequest = 0;
    const localToday = new Date();
    const todayValue = [
        localToday.getFullYear(),
        String(localToday.getMonth() + 1).padStart(2, "0"),
        String(localToday.getDate()).padStart(2, "0")
    ].join("-");
    dateInput.min = todayValue;

    async function checkAvailability() {
        const requestNumber = ++availabilityRequest;
        const room = roomInput.value;
        const date = dateInput.value;
        if (!room || !date) {
            showFormMessage(availabilityMessage, "Choose a room and date to check availability.", "");
            return;
        }

        showFormMessage(availabilityMessage, "Checking availability…", "pending");
        try {
            const queryValues = { room, date };
            const hasStartTime = startTimeInput.value !== "";
            const hasEndTime = endTimeInput.value !== "";
            if (hasStartTime && hasEndTime &&
                startTimeInput.value < endTimeInput.value) {
                queryValues.startTime = startTimeInput.value;
                queryValues.endTime = endTimeInput.value;
            }
            const query = new URLSearchParams(queryValues);
            const response = await fetch(apiUrl(`/api/bookings?${query.toString()}`), {
                cache: "no-store"
            });
            const contentType = response.headers.get("content-type") || "";
            if (!contentType.toLowerCase().includes("application/json")) {
                throw new Error("The server returned an unexpected response while checking availability.");
            }

            const result = await response.json();
            if (!response.ok) {
                throw new Error(result.message || "Availability could not be checked.");
            }
            if (requestNumber !== availabilityRequest) return;

            if (result.available) {
                const message = queryValues.startTime
                    ? "This room is available for the selected time."
                    : "No bookings are recorded for this room on the selected date.";
                showFormMessage(availabilityMessage, message, "success");
            } else {
                const times = result.bookings.map(function (booking) {
                    return `${booking.startTime}–${booking.endTime}`;
                }).join(", ");
                showFormMessage(availabilityMessage, `Already booked: ${times}. Choose a different time.`, "");
            }
        } catch (error) {
            if (requestNumber !== availabilityRequest) return;
            console.error("Unable to check room availability:", error);
            showFormMessage(availabilityMessage, `${error.message} You can still submit; the server will check again.`, "");
        }
    }

    roomInput.addEventListener("change", checkAvailability);
    dateInput.addEventListener("change", checkAvailability);
    startTimeInput.addEventListener("change", checkAvailability);
    endTimeInput.addEventListener("change", checkAvailability);

    bookingForm.addEventListener("input", function () {
        showFormMessage(message, "", "");
    });

    bookingForm.addEventListener("submit", async function (event) {
        event.preventDefault();
        if (!bookingForm.reportValidity()) return;

        const values = Object.fromEntries(new FormData(bookingForm).entries());
        if (values.endTime <= values.startTime) {
            showFormMessage(message, "Choose valid times, and make sure the end time is later than the start time.", "");
            endTimeInput.focus();
            return;
        }
        if (!uhEmailPattern.test(values.email)) {
            showFormMessage(message, "Please use your UH Cougarnet student email address.", "");
            document.getElementById("email").focus();
            return;
        }

        setFormBusy(bookingForm, true, "Sending request...");
        showFormMessage(message, "Sending your request securely…", "pending");
        try {
            const successMessage = await submitRequest("/api/bookings", values);
            showFormMessage(message, successMessage, "success");
            bookingForm.reset();
            dateInput.min = todayValue;
            showFormMessage(availabilityMessage, "Choose a room and date to check availability.", "");
        } catch (error) {
            showFormMessage(message, error.message, "");
            checkAvailability();
        } finally {
            setFormBusy(bookingForm, false);
        }
    });
}

const contactForm = document.getElementById("contactForm");
if (contactForm) {
    const message = document.getElementById("contactStatus");
    contactForm.addEventListener("input", function () {
        showFormMessage(message, "", "");
    });

    contactForm.addEventListener("submit", async function (event) {
        event.preventDefault();
        if (!contactForm.reportValidity()) return;

        const values = Object.fromEntries(new FormData(contactForm).entries());
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) {
            showFormMessage(message, "Please enter a valid email address.", "");
            document.getElementById("contactEmail").focus();
            return;
        }

        setFormBusy(contactForm, true, "Sending message...");
        showFormMessage(message, "Sending your message securely…", "pending");
        try {
            const successMessage = await submitRequest("/api/contact", values);
            showFormMessage(message, successMessage, "success");
            contactForm.reset();
        } catch (error) {
            showFormMessage(message, error.message, "");
        } finally {
            setFormBusy(contactForm, false);
        }
    });
}

const loginDialog = document.getElementById("loginDialog");
if (loginDialog) {
    const loginForm = document.getElementById("loginForm");
    const loginStatus = document.getElementById("loginStatus");
    const loginTrigger = document.querySelector("[data-open-login]");
    const loginEmail = document.getElementById("loginEmail");
    const loginPassword = document.getElementById("loginPassword");
    const logoutButton = document.getElementById("logoutButton");

    function updateDemoSession() {
        let email = "";
        try {
            email = sessionStorage.getItem("uhslDemoEmail") || "";
        } catch (error) {
            console.error("Unable to read the demo sign-in session:", error);
            showFormMessage(loginStatus, "Your browser blocked the demo session. Check your privacy settings and try again.", "");
            return;
        }
        if (loginTrigger) loginTrigger.textContent = email ? "Demo signed in ✓" : "Student sign in ↗";
        if (logoutButton) logoutButton.hidden = !email;
        if (email) {
            showFormMessage(loginStatus, `Demo session active for ${email}. Your password was not saved.`, "success");
        }
    }

    function openLogin() {
        if (!loginDialog.open) loginDialog.showModal();
        loginEmail.focus();
    }

    function closeLogin() {
        loginDialog.close();
    }

    document.querySelectorAll("[data-open-login]").forEach(function (button) {
        button.addEventListener("click", openLogin);
    });
    document.querySelectorAll("[data-close-login]").forEach(function (button) {
        button.addEventListener("click", closeLogin);
    });
    loginDialog.addEventListener("click", function (event) {
        if (event.target === loginDialog) closeLogin();
    });
    loginDialog.addEventListener("close", function () {
        if (window.location.hash === "#login") {
            history.replaceState(null, "", window.location.pathname + window.location.search);
        }
    });

    const passwordToggle = document.querySelector("[data-toggle-password]");
    if (passwordToggle) {
        passwordToggle.addEventListener("click", function () {
            const isVisible = loginPassword.type === "text";
            loginPassword.type = isVisible ? "password" : "text";
            passwordToggle.textContent = isVisible ? "Show" : "Hide";
            passwordToggle.setAttribute("aria-label", isVisible ? "Show password" : "Hide password");
        });
    }

    if (window.location.hash === "#login") openLogin();
    updateDemoSession();
    loginForm.addEventListener("submit", function (event) {
        event.preventDefault();
        if (!loginForm.reportValidity()) return;
        if (!uhEmailPattern.test(loginEmail.value.trim())) {
            showFormMessage(loginStatus, "Please enter a UH Cougarnet email address. This demo does not authenticate UH accounts.", "");
            loginEmail.focus();
            return;
        }
        if (loginPassword.value.length < 8) {
            showFormMessage(loginStatus, "For this demo, use a sample password with at least 8 characters. Don’t use your UH password.", "");
            loginPassword.focus();
            return;
        }

        try {
            sessionStorage.setItem("uhslDemoEmail", loginEmail.value.trim());
        } catch (error) {
            console.error("Unable to save the demo sign-in session:", error);
            showFormMessage(loginStatus, "Your browser couldn’t start a demo session. Check your privacy settings and try again.", "");
            return;
        }

        showFormMessage(loginStatus, `Demo sign-in successful. Welcome, ${loginEmail.value.trim()}! No password was sent or saved.`, "success");
        loginPassword.value = "";
        updateDemoSession();
    });

    if (logoutButton) {
        logoutButton.addEventListener("click", function () {
            try {
                sessionStorage.removeItem("uhslDemoEmail");
            } catch (error) {
                console.error("Unable to end the demo sign-in session:", error);
                showFormMessage(loginStatus, "Your browser couldn’t end the demo session. Please check your privacy settings.", "");
                return;
            }
            loginForm.reset();
            showFormMessage(loginStatus, "Demo sign-out successful.", "success");
            updateDemoSession();
            loginDialog.close();
        });
    }
}
