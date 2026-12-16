const chat = document.getElementById("chat");
const historyBox = document.getElementById("history");
const count = document.getElementById("count");
async function refresh() {
  const response = await fetch("/alerts/count");
  if (response.redirected) return;
  const unread = await response.json();
  count.textContent = unread || "";
  if (!chat) return;
  const messages = await (await fetch(chat.action + "/history")).json();
  historyBox.replaceChildren();
  for (const message of messages) {
    const bubble = document.createElement("div");
    bubble.className = message.mine ? "bubble mine" : "bubble";
    bubble.textContent = message.text;
    historyBox.append(bubble);
  }
  historyBox.scrollTop = historyBox.scrollHeight;
}
if (chat)
  chat.onsubmit = async (event) => {
    event.preventDefault();
    const response = await fetch(chat.action, {
      method: "POST",
      body: new URLSearchParams(new FormData(chat)),
    });
    if (response.status !== 201)
      return alert("Message not sent. Check your login and try again.");
    chat.reset();
    await refresh();
  };
refresh();
if (window.io) {
  const socket = io({ transports: ["websocket"] });
  socket.on("connect", refresh);
  socket.on("activity", refresh);
}
