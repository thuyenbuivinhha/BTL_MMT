
const username = sessionStorage.getItem("username");

if (!username) {
    window.location.href = "login.html";
}

document.getElementById("usernameDisplay").textContent =
    `Logged in as: ${username}`;

async function sendMessage(text) {
    const response = await fetch("/api/send", {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            sender: username,
            text: text
        })
    });

    if (!response.ok) {
        throw new Error("Send failed");
    }
}

async function loadMessages() {
    const response = await fetch("/api/messages");

    if (!response.ok) {
        throw new Error("Cannot load messages");
    }

    const data = await response.json();
    const container = document.getElementById("messages");

    container.replaceChildren();

    for (const msg of data.messages) {
        const line = document.createElement("p");
        line.textContent = `${msg.sender}: ${msg.text}`;
        container.appendChild(line);
    }
}

document.getElementById("chatForm")
    .addEventListener("submit", async (event) => {
        event.preventDefault();

        const input = document.getElementById("messageInput");
        const text = input.value.trim();

        if (!text) return;

        try {
            await sendMessage(text);
            input.value = "";
            await loadMessages();
        } catch (error) {
            document.getElementById("status").textContent =
                error.message;
        }
    });

setInterval(() => {
    loadMessages().catch(console.error);
}, 1000);

loadMessages().catch(console.error);
document.getElementById("loginBtn")
    .addEventListener("click", (event) => {
        event.preventDefault();

        const username = document
            .getElementById("username").value.trim();

        if (!username) {
            alert("Please enter username");
            return;
        }

        sessionStorage.setItem("username", username);
        window.location.href = "chat.html";
    });
