const loginBtn = document.getElementById("loginBtn");
if (loginBtn) {
    loginBtn.addEventListener("click", function () {
        const username = document.getElementById("username").value.trim();
        if (!username) {
            alert("Vui lòng nhập tên đăng nhập!");
            return;
        }
        sessionStorage.setItem("username", username);
        window.location.href = "/chat.html";
    });
}
const chatForm = document.getElementById("chatForm");
if (chatForm) {
    const username = sessionStorage.getItem("username");
    if (!username) {
        window.location.href = "/login.html";
    } else {
        const messagesContainer = document.getElementById("messages");
        const messageInput = document.getElementById("messageInput");
        const status = document.getElementById("status");
        const groupBtn = document.getElementById("groupBtn");
        const privateBtn = document.getElementById("privateBtn");
        const privateOptions = document.getElementById("privateOptions");
        const receiverInput = document.getElementById("receiverInput");
        const openChatBtn = document.getElementById("openChatBtn");
        const chatTitle = document.getElementById("chatTitle");
        const userList = document.getElementById("userList");
        document.getElementById("usernameDisplay").textContent =
            `Logged in as: ${username}`;
        let currentType = "group";
        let currentPeer = null;
        let loading = false;
        let lastMessages = "";
        let lastUsers = "";
        let chatVersion = 0;
        function clearChat() {
            chatVersion++;
            lastMessages = "";
            messagesContainer.replaceChildren();
            status.textContent = "";
        }
        groupBtn.addEventListener("click", function () {
            currentType = "group";
            currentPeer = null;
            privateOptions.style.display = "none";
            chatTitle.textContent = "Group Chat - general";
            clearChat();
            loadMessages();
        });
        privateBtn.addEventListener("click", function () {
            currentType = "private";
            currentPeer = null;
            privateOptions.style.display = "block";
            chatTitle.textContent = "Choose a user";
            clearChat();
        });
        openChatBtn.addEventListener("click", function () {
            const peer = receiverInput.value.trim();
            if (!peer || peer === username) {
                alert("Không có username hợp lệ");
                return;
            }
            currentType = "private";
            currentPeer = peer;
            chatTitle.textContent = `Private Chat: ${username} ↔ ${peer}`;
            clearChat();
            loadMessages();
        });
        async function loadMessages() {
            if (loading) return;
            if (currentType === "private" && !currentPeer) return;
            loading = true;
            const requestedType = currentType;
            const requestedPeer = currentPeer;
            const requestedVersion = chatVersion;
            try {
                let response;
                if (requestedType === "group") {
                    response = await fetch("/api/group/messages");
                } else {
                    response = await fetch("/api/private/messages", {
                        method: "POST",
                        headers: {
                            "Content-Type": "application/json"
                        },
                        body: JSON.stringify({
                            username: username,
                            peer: requestedPeer
                        })
                    });
                }
                if (!response.ok) {
                    throw new Error("Không thể tải tin nhắn");
                }
                const data = await response.json();
                if (requestedVersion !== chatVersion) return;
                const newMessages = JSON.stringify(data.messages || []);
                if (newMessages === lastMessages) {
                    status.textContent = "";
                    return;}
                lastMessages = newMessages;
                const atBottom =
                    messagesContainer.scrollHeight -
                    messagesContainer.scrollTop -
                    messagesContainer.clientHeight < 40;
                messagesContainer.replaceChildren();
                for (const msg of data.messages || []) {
                    if (requestedType === "group" &&
                        (msg.type !== "group" || msg.room !== "general")) {
                        continue;
                    }
                    const p = document.createElement("p");
                    p.textContent = `${msg.sender}: ${msg.text}`;
                    messagesContainer.appendChild(p);
                }
                if (atBottom) {
                    messagesContainer.scrollTop =
                        messagesContainer.scrollHeight;
                }
                status.textContent = "";
            } catch (error) {
                if (requestedVersion === chatVersion) {
                    status.textContent = error.message;
                }
            } finally {
                loading = false;
            }
        }
        chatForm.addEventListener("submit", async function (event) {
            event.preventDefault();
            const text = messageInput.value.trim();
            if (!text) return;
            if (currentType === "private" && !currentPeer) {
                alert("Bạn chưa chọn người nhận!");
                return;
            }
            const payload = currentType === "group" ? {
                    type: "group",
                    room: "general",
                    sender: username,
                    text: text
                }: {
                    type: "private",
                    sender: username,
                    receiver: currentPeer,
                    text: text
                };
            try {
                const response = await fetch("/api/send", {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify(payload)
                });
                if (!response.ok) {
                    throw new Error("Gửi tin nhắn thất bại");
                }
                const result = await response.json();
                if (result.status !== "success") {
                    throw new Error(result.error || "Gửi thất bại");
                }
                messageInput.value = "";
                status.textContent = "";
                await loadMessages();
            } catch (error) {
                status.textContent = error.message;
            }
        });
        async function registerUser() {
            const response = await fetch("/api/users/register", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ username: username })
            });

            if (!response.ok) {
                throw new Error("Could not register user");
            }
        }
        async function loadUsers() {
            const response = await fetch("/api/users");
            if (!response.ok) {
                throw new Error("Could not load users");
            }
            const data = await response.json();
            const newUsers = JSON.stringify(data.users || []);
            if (newUsers === lastUsers) return;
            lastUsers = newUsers;
            userList.replaceChildren();
            for (const user of data.users || []) {
                if (user === username) continue;
                const button = document.createElement("button");
                button.type = "button";
                button.textContent = user;
                button.addEventListener("click", function () {
                    currentType = "private";
                    currentPeer = user;
                    privateOptions.style.display = "block";
                    receiverInput.value = user;
                    chatTitle.textContent =
                        `Private Chat: ${username} ↔ ${user}`;
                    clearChat();
                    loadMessages();
                });
                userList.appendChild(button);
            }
        }
        loadMessages();
        registerUser().catch(console.error);
        loadUsers().catch(console.error);

        setInterval(loadMessages, 1000);
        setInterval(() => registerUser().catch(console.error), 10000);
        setInterval(() => loadUsers().catch(console.error), 3000);
    }
}
