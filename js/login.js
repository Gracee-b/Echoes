console.log("login.js connected");

const form = document.getElementById("loginForm");

form.addEventListener("submit", function (e) {

    e.preventDefault();

    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value.trim();

    if (email === "" || password === "") {
        alert("Please fill all fields.");
        return;
    }

    // Get all users
    const users = JSON.parse(localStorage.getItem("users")) || [];

    // Find matching user
    const foundUser = users.find(function(user) {
        return user.email === email && user.password === password;
    });

    if (!foundUser) {
        alert("Invalid Email or Password");
        return;
    }

    // Save logged in user
    localStorage.setItem("currentUser", JSON.stringify({
    name: foundUser.name,
    email: foundUser.email
}));

    alert("Login Successful!");

    window.location.href = "journal.html";

});