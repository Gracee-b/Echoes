console.log("signup.js connected");

// Get the signup form
const form = document.getElementById("signupForm");

// Run this code when the form is submitted
form.addEventListener("submit", function (e) {

    // Prevent page refresh
    e.preventDefault();

    // Get values from input fields
    const name = document.getElementById("name").value.trim();
    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value.trim();
    const confirmPassword = document.getElementById("confirmPassword").value.trim();

    // 1. Check if any field is empty
    if (
        name === "" ||
        email === "" ||
        password === "" ||
        confirmPassword === ""
    ) {
        alert("Please fill all the fields.");
        return;
    }

    // 2. Check if passwords match
    if (password !== confirmPassword) {
        alert("Passwords do not match.");
        return;
    }

    // 3. Check password length
    if (password.length < 6) {
        alert("Password must be at least 6 characters long.");
        return;
    }

    // 4. Get all registered users from Local Storage
    let users = JSON.parse(localStorage.getItem("users")) || [];

    // 5. Check if email already exists
    const existingUser = users.find(function (user) {
        return user.email === email;
    });

    if (existingUser) {
        alert("An account with this email already exists.");
        return;
    }

    // 6. Create a new user object
    const user = {
        name: name,
        email: email,
        password: password
    };

    // 7. Add the new user to the array
    users.push(user);

    // 8. Save updated users array
    localStorage.setItem("users", JSON.stringify(users));

    // 9. Success message
    alert("Account Created Successfully!");
    form.reset();

    // 10. Redirect to Login Page
    window.location.href = "login.html";

});