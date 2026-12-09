// js/login.js - LocalStorage login (demo-grade auth)

const form = document.getElementById("loginForm");

function showError(text) {
    let el = form.querySelector("#authMsg");
    if (!el) {
        el = document.createElement("p");
        el.id = "authMsg";
        el.setAttribute("role", "alert");
        form.querySelector("button[type=submit]").before(el);
    }
    el.className = "small mb-3 text-danger";
    el.textContent = text;
}

form.addEventListener("submit", function (e) {
    e.preventDefault();

    const email = document.getElementById("email").value.trim().toLowerCase();
    const password = document.getElementById("password").value; // not trimmed

    if (!email || !password) {
        showError("Please fill all fields.");
        return;
    }

    let users = [];
    try {
        users = JSON.parse(localStorage.getItem("users")) || [];
    } catch (err) {
        users = [];
    }

    // Case-insensitive email match also works for accounts created before this change
    const foundUser = users.find(
        u => u.email.toLowerCase() === email && u.password === password
    );

    if (!foundUser) {
        showError("Invalid email or password.");
        return;
    }

    localStorage.setItem("currentUser", JSON.stringify({
        name: foundUser.name,
        email: foundUser.email
    }));

    window.location.href = "journal.html";
});