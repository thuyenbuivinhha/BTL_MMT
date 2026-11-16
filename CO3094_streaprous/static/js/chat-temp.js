let username = sessionStorage.getItem("username");
if (!username) {
    username = "guest";
    sessionStorage.setItem("username", username);
}

document.getElementById("usernameDisplay").textContent =
    `Logged in as: ${username}`;

let currentChat = "all"

async function sendMessage(text) {
    const response = await fetch("/api/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sender: username, text: text })
    });

    if (!response.ok) {
        throw new Error("Send failed");
    }
}

async function loadMessages() {
    const response = await fetch(`/api/messages?sender=${encodeURIComponent(username)}&to=${encodeURIComponent(currentChat)}`, {
        method: "GET",
        headers: {
            "Content-Type": "application/json"
        }
    });

    if (!response.ok) {
        throw new Error("Cannot load messages");
    }

    const data = await response.json();
    const container = document.getElementById("messages");
    container.replaceChildren();

    for (const msg of data.messages) {
        const p = document.createElement("p");
        p.textContent = `${msg.sender}: ${msg.text}`;
        container.appendChild(p);
    }
}

document.getElementById("chatForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const text = document.getElementById("messageInput").value.trim();
    if (!text) return;
    try {
        const response = await fetch("/api/messages", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                sender: username,
                to: currentChat,
                text: text
            })
        });
        if (!response.ok) {
            throw new Error("Cannot send message");
        }
        document.getElementById("messageInput").value = "";
        document.getElementById("status").textContent = "";
        await loadMessages();
    } catch (err) {
        document.getElementById("status").textContent = err.message;
    }
});

setInterval(() => loadMessages().catch(console.error), 1000);
loadMessages().catch(console.error);

async function loadUsers() {
    const response = await fetch("/api/users");

    if (!response.ok) {
        throw new Error("Cannot load users");
    }

    const data = await response.json();
    const users = data.users;
    const container = document.getElementById("userList");
    container.replaceChildren();
    const userList = ["all", ...users.filter((u) => u !== username)];

    for (const name of userList) {
        const li = document.createElement("li");
        li.textContent = name === "all" ? "# Chat chung" : name;
        li.dataset.chat = name;
        li.className = name === currentChat ? "active" : "";
        container.appendChild(li);
    }
}

document.getElementById("userList").addEventListener("click", async (e) => {
    const li = e.target.closest("li");
    if (!li) {
        return;
    }
    currentChat = li.dataset.chat;
    document.getElementById("chatTitle").textContent = li.textContent;
    document.getElementById("messages").replaceChildren();
    await loadUsers();
    await loadMessages();
});

setInterval(() => loadUsers().catch(console.error), 10000);
loadUsers();

