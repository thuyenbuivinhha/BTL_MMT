document.getElementById("loginBtn").addEventListener("click", async() => {
    const username = document.getElementById("username").value.trim();
    if (!username) return;

    try {
        const response = await fetch("/api/users", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                username: username
            })
        });
        if (!response.ok) {
            throw new Error("Cannot save username");
        }
        sessionStorage.setItem("username", username);
        window.location.href = "chat.html";
    } catch (err) {
        alert(err.message);
    }
});