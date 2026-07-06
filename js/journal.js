console.log("journal.js connected");

// ============================
// Check Login
// ============================

const currentUser = JSON.parse(localStorage.getItem("currentUser"));
if (!currentUser) {
    window.location.href = "login.html";
}
const entriesKey = `entries_${currentUser.email}`;
const moodKey = `mood_${currentUser.email}`;



// ============================
// Welcome Message
// ============================

document.getElementById("welcome").innerText =
`Welcome, ${currentUser.name} 🌸`;

const today = new Date();

const options = {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric"
};

document.getElementById("todayDate").innerText =
today.toLocaleDateString("en-US", options);

// ============================
// Logout
// ============================

document.getElementById("logoutBtn").addEventListener("click", function () {

    localStorage.removeItem("currentUser");

    window.location.href = "login.html";

});

// ============================
// Mood Selection
// ============================

const moodCards = document.querySelectorAll(".mood-card");

const moodText = document.getElementById("selectedMood");

let selectedMood = "None";

const moodEmojis = {

    Happy: "😊",

    Calm: "😌",

    Excited: "🤩",

    Okay: "🙂",

    Sad: "😔"

};

// Load saved mood

const savedMood = localStorage.getItem(moodKey);

if (savedMood) {

    selectedMood = savedMood;

    moodText.innerHTML =
        `Today's Mood : ${moodEmojis[savedMood]} ${savedMood}`;

    moodCards.forEach(card => {

        if (card.dataset.mood === savedMood) {

            card.classList.add("selectedMood");

        }

    });

}

// Click on mood

moodCards.forEach(card => {

    card.addEventListener("click", function () {

        moodCards.forEach(c => {

            c.classList.remove("selectedMood");

        });

        this.classList.add("selectedMood");

        selectedMood = this.dataset.mood;

        localStorage.setItem(moodKey, selectedMood);

        moodText.innerHTML =
            `Today's Mood : ${moodEmojis[selectedMood]} ${selectedMood}`;

    });

});

// ============================
// Save Journal
// ============================

document.getElementById("saveBtn").addEventListener("click", function () {

    const text = document.getElementById("journalText").value.trim();

    if (text === "") {

        alert("Please write something.");

        return;

    }

    let entries = JSON.parse(localStorage.getItem(entriesKey)) || [];

   entries.unshift({

    text:text,

    mood:selectedMood,

    date:today.toLocaleDateString("en-US",options),

    fullDate:new Date().toISOString().split("T")[0]

});

    localStorage.setItem(entriesKey, JSON.stringify(entries));

    document.getElementById("journalText").value = "";

    showEntries();

    updateStats();

});

// ============================
// Show Entries
// ============================

function showEntries() {

    const container = document.getElementById("entriesContainer");

    const entries = JSON.parse(localStorage.getItem(entriesKey)) || [];

    const keyword = document
        .getElementById("searchInput")
        .value
        .toLowerCase();

    document.getElementById("entriesCountText").innerText =
        entries.length + " Entries";

    if (entries.length === 0) {

        container.innerHTML =
        `<p class="text-center text-muted">
        No Journal Entries Yet 🌸
        </p>`;

        return;

    }

    container.innerHTML = "";

    entries.forEach((entry, index) => {

        if (
            !entry.text.toLowerCase().includes(keyword) &&
            !entry.mood.toLowerCase().includes(keyword)
        ) {
            return;
        }

        container.innerHTML += `

        <div class="entry-card">

            <div class="entry-header">

                <div>😊 ${entry.mood}</div>

                <div class="entry-date">

                    ${entry.date}

                </div>

            </div>

            <div class="entry-text">

                ${entry.text}

            </div>

            <div class="entry-buttons">

                <button
                class="edit-btn"
                onclick="editEntry(${index})">

                    📝 Edit

                </button>

                <button
                class="delete-btn"
                onclick="deleteEntry(${index})">

                    🗑 Delete

                </button>

            </div>

        </div>

        `;

    });

}

// ============================
// Delete Entry
// ============================

function deleteEntry(index) {

    let entries = JSON.parse(localStorage.getItem(entriesKey)) || [];

    if (confirm("Delete this journal entry?")) {

        entries.splice(index, 1);

        localStorage.setItem(entriesKey, JSON.stringify(entries));

        showEntries();

        updateStats();

    }

}

// ============================
// Edit Entry
// ============================

function editEntry(index) {

    let entries = JSON.parse(localStorage.getItem(entriesKey)) || [];

    document.getElementById("journalText").value =
        entries[index].text;

    deleteEntry(index);

}

// ============================
// Statistics
// ============================

function updateStats() {

    const entries = JSON.parse(localStorage.getItem(entriesKey)) || [];

    document.getElementById("entriesCount").innerText =
        entries.length;

    document.getElementById("streak").innerText =
        entries.length;

    let happy = 0;

    entries.forEach(entry => {

        if (entry.mood === "Happy") {

            happy++;

        }

    });

    document.getElementById("happyCount").innerText =
        happy;

    document.getElementById("monthCount").innerText =
        entries.length;

}

// ============================
// Search
// ============================

document.getElementById("searchInput")
.addEventListener("input", showEntries);

// ============================
// Initial Load
// ============================

showEntries();

updateStats();
const calendar=document.getElementById("calendarDate");

calendar.addEventListener("change",showCalendarEntry);

function showCalendarEntry(){

const selectedDate=calendar.value;

const entries=JSON.parse(localStorage.getItem(entriesKey)) || [];

const result=document.getElementById("calendarResult");

const entry=entries.find(function(e){

return e.fullDate===selectedDate;

});

if(entry){

result.innerHTML=`

<h4>😊 ${entry.mood}</h4>

<p>${entry.text}</p>

`;

}

else{

result.innerHTML=`

<p>No journal found for this date 🌸</p>

`;

}

}
// ===========================
// DARK MODE
// ===========================

const themeBtn = document.getElementById("themeBtn");

// Load saved theme
const savedTheme = localStorage.getItem("theme");

if(savedTheme === "dark"){

document.body.classList.add("dark");

themeBtn.innerHTML="☀️";

}

themeBtn.addEventListener("click",function(){

document.body.classList.toggle("dark");

if(document.body.classList.contains("dark")){

localStorage.setItem("theme","dark");

themeBtn.innerHTML="☀️";

}

else{

localStorage.setItem("theme","light");

themeBtn.innerHTML="🌙";

}

});
document.getElementById("logoutBtn").addEventListener("click", function () {

    if(confirm("Are you sure you want to logout?")){

        localStorage.removeItem("currentUser");

        window.location.href="login.html";

    }

});
const textarea=document.getElementById("journalText");

const counter=document.getElementById("charCount");

textarea.addEventListener("input",function(){

counter.innerHTML=

textarea.value.length+" / 500 characters";

});
const quotes=[

"Every day is a fresh beginning.",

"Celebrate small victories.",

"Progress is better than perfection.",

"Your future self will thank you.",

"One positive thought can change your day.",

"Happiness grows when shared.",

"Small steps every day lead to big results."

];

const random=Math.floor(Math.random()*quotes.length);

document.getElementById("dailyQuote").innerHTML=

quotes[random];
const menuItems = document.querySelectorAll(".menu li");

menuItems.forEach(item => {

    item.addEventListener("click", function () {

        menuItems.forEach(li => li.classList.remove("active"));

        this.classList.add("active");

    });

});