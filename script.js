const $ = (id) => document.getElementById(id);
const form = $("form"), input = $("input"), send = $("send"), chatArea = $("chat");
const sidebar = $("sidebar"), overlay = $("overlay"), menu = $("menu");
const KEY = "roshan-ai-chats";

let chats = load();
let activeId = null;          // null = new, empty chat
const pending = new Set();    // chats waiting for a reply

function load() {
  try { return JSON.parse(localStorage.getItem(KEY)) || []; }
  catch { return []; }
}

function save() {
  try { localStorage.setItem(KEY, JSON.stringify(chats)); }
  catch { /* storage blocked: history lasts until refresh */ }
}

const activeChat = () => chats.find((c) => c.id === activeId);

function bubble(role, text) {
  const row = document.createElement("div");
  row.className = "msg " + role;
  const body = document.createElement("div");
  body.className = "bubble";
  body.textContent = text;    // textContent keeps user input safe
  row.append(body);
  return row;
}

function render() {
  const chat = activeChat();
  $("welcome").hidden = Boolean(chat);
  $("messages").replaceChildren(
    ...(chat ? chat.messages.map((m) => bubble(m.role, m.text)) : [])
  );

  if (pending.has(activeId)) {
    const typing = bubble("bot", "ROSHAN AI is typing…");
    typing.classList.add("typing");
    $("messages").append(typing);
  }

  $("history").replaceChildren(...chats.map((c) => {
    const li = document.createElement("li");
    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = c.title;
    if (c.id === activeId) btn.className = "active";
    btn.onclick = () => { activeId = c.id; toggleSidebar(false); render(); };
    li.append(btn);
    return li;
  }));

  updateSend();
  chatArea.scrollTop = chat ? chatArea.scrollHeight : 0;
}

// Temporary demo reply. Later, replace this with a call to your own backend.
function demoReply(text) {
  const t = text.toLowerCase();
  if (/^(hi|hello|hey|namaste)\b/.test(t)) return "Hello! I'm ROSHAN AI. How can I help you?";
  if (t.includes("study")) return "Demo study plan:\n1. Revise for 45 minutes\n2. Take a 10-minute break\n3. Practise questions for 45 minutes";
  if (t.includes("business")) return "Demo idea: a tiffin service for students and office workers in your area.";
  if (t.includes("email")) return "Demo draft:\nSubject: Quick request\n\nHello,\nI hope you are well. I'm writing to ask about…\n\nThank you";
  return `This is a demo response. You said: "${text}"`;
}

function sendMessage(text) {
  text = text.trim();
  if (!text || pending.has(activeId)) return;

  let chat = activeChat();
  if (!chat) {
    chat = { id: Date.now(), title: text.slice(0, 40), messages: [] };
    chats.unshift(chat);
    activeId = chat.id;
  }
  chat.messages.push({ role: "user", text });
  pending.add(chat.id);
  input.value = "";
  resize();
  save();
  render();

  setTimeout(() => {
    chat.messages.push({ role: "bot", text: demoReply(text) });
    pending.delete(chat.id);
    save();
    render();
  }, 900);
}

function updateSend() {
  send.disabled = !input.value.trim() || pending.has(activeId);
}

function resize() {
  input.style.height = "auto";
  input.style.height = input.scrollHeight + "px";
}

function toggleSidebar(open) {
  sidebar.classList.toggle("open", open);
  overlay.classList.toggle("show", open);
  menu.setAttribute("aria-expanded", open);
}

form.addEventListener("submit", (e) => { e.preventDefault(); sendMessage(input.value); });
input.addEventListener("input", () => { resize(); updateSend(); });
input.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
    e.preventDefault();
    sendMessage(input.value);
  }
});

$("newChat").onclick = () => {
  activeId = null;
  input.value = "";
  resize();
  toggleSidebar(false);
  render();
};
menu.onclick = () => toggleSidebar(true);
overlay.onclick = () => toggleSidebar(false);
document.addEventListener("keydown", (e) => { if (e.key === "Escape") toggleSidebar(false); });

document.querySelectorAll(".suggestions button").forEach((b) => {
  b.onclick = () => sendMessage(b.textContent);
});

render();
