// js/signup.js - LocalStorage signup (demo-grade auth) with input checks

const form = document.getElementById("signupForm");

// Inline message above the submit button (created automatically, no HTML edit needed)
function showMessage(text, type = "error") {
    let el = form.querySelector("#authMsg");
    if (!el) {
        el = document.createElement("p");
        el.id = "authMsg";
        el.setAttribute("role", "alert");
        form.querySelector("button[type=submit]").before(el);
    }
    el.className = "small mb-3 " + (type === "error" ? "text-danger" : "text-success");
    el.textContent = text;
}

// Basic format check: catches typos like "abc@" or "abc@gmail".
// It cannot prove that the address really exists.
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// Only these email providers can sign up. Add or remove domains as you like.
// For Gmail only, use: ["gmail.com"]
const ALLOWED_DOMAINS = [
    "gmail.com", "yahoo.com", "yahoo.in", "outlook.com", "hotmail.com",
    "live.com", "icloud.com", "proton.me", "protonmail.com", "rediffmail.com"
];

// Common typos -> suggested fix
const TYPO_FIXES = {
    "gmial.com": "gmail.com", "gmai.com": "gmail.com", "gamil.com": "gmail.com",
    "gmal.com": "gmail.com", "gmail.co": "gmail.com", "gmail.con": "gmail.com",
    "yaho.com": "yahoo.com", "hotmal.com": "hotmail.com", "outlok.com": "outlook.com"
};

form.addEventListener("submit", function (e) {
    e.preventDefault();

    const name = document.getElementById("name").value.trim();
    const email = document.getElementById("email").value.trim().toLowerCase();
    const password = document.getElementById("password").value;          // not trimmed
    const confirmPassword = document.getElementById("confirmPassword").value;

    if (!name || !email || !password || !confirmPassword) {
        showMessage("Please fill all the fields.");
        return;
    }

    if (!EMAIL_PATTERN.test(email)) {
        showMessage("Please enter a valid email address.");
        return;
    }

    const [localPart, domain] = email.split("@");

    if (TYPO_FIXES[domain]) {
        showMessage(`Did you mean ${localPart}@${TYPO_FIXES[domain]}?`);
        return;
    }

    if (!ALLOWED_DOMAINS.includes(domain)) {
        showMessage("Please use a Gmail, Yahoo, Outlook, iCloud or similar email address.");
        return;
    }

    if (password.length < 6) {
        showMessage("Password must be at least 6 characters long.");
        return;
    }

    if (password !== confirmPassword) {
        showMessage("Passwords do not match.");
        return;
    }

    let users = [];
    try {
        users = JSON.parse(localStorage.getItem("users")) || [];
    } catch (err) {
        users = [];
    }

    // Case-insensitive, so Srii@Gmail.com and srii@gmail.com are one account
    const exists = users.some(u => u.email.toLowerCase() === email);
    if (exists) {
        showMessage("An account with this email already exists.");
        return;
    }

    users.push({ name, email, password });
    localStorage.setItem("users", JSON.stringify(users));

    showMessage("Account created! Redirecting to login…", "success");
    form.reset();

    setTimeout(function () {
        window.location.href = "login.html";
    }, 1000);
});