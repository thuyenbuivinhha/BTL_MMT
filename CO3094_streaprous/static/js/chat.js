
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
        document.getElementById("usernameDisplay").textContent =
            `Logged in as: ${username}`;
        let currentType = "group";
        let currentPeer = null;
        let loading = false;
        let loadMessages = "";
        groupBtn.addEventListener("click", function () {
            currentType = "group";
            currentPeer = null;
            privateOptions.style.display = "none";
            chatTitle.textContent = "Group Chat - general";
            messagesContainer.replaceChildren();
            loadMessages();
        });
        privateBtn.addEventListener("click", function () {
            currentType = "private";
            privateOptions.style.display = "block";
            currentPeer = null;
            chatTitle.textContent = "Choose a user";
            messagesContainer.replaceChildren();
        });

        openChatBtn.addEventListener("click", function () {
            const peer = receiverInput.value.trim();
            if (!peer || peer === username) {
                alert("Vui lòng nhập username người nhận hợp lệ!");
                return;
            }
            currentPeer = peer;
            chatTitle.textContent = `Private Chat: ${username} ↔ ${peer}`;
            messagesContainer.replaceChildren();
            loadMessages();
        });
        async function loadMessages() {
            if (loading) return;
            if (currentType === "private" && !currentPeer) return;
            loading = true;
            const requestedType = currentType;
            const requestedPeer = currentPeer;
            try {
                let response;

                if (requestedType === "group") {
                    console.log("Private request:", {
                        username: username,
                        peer: requestedPeer
                    })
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
                if (requestedType !== currentType ||
                    requestedPeer !== currentPeer) {
                    return;
                }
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
            } catch (error) {
                status.textContent = error.message;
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
            const payload = currentType === "group"
                ? {
                    type: "group",
                    room: "general",
                    sender: username,
                    text: text
                }
                : {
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
        loadMessages();
        setInterval(loadMessages, 1000);
        registerUser().catch(console.error);
        loadUsers().catch(console.error);

        setInterval(() => registerUser().catch(console.error), 10000);
        setInterval(() => loadUsers().catch(console.error), 3000);
    }
    const userList = document.getElementById("userList");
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
        userList.replaceChildren();
        for (const user of data.users) {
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
                messagesContainer.replaceChildren();
                loadMessages();
            });
            userList.appendChild(button);
        }
    }
}
