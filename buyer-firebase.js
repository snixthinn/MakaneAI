// buyer-firebase.js — Buyer page cookie-authenticated API logic (no direct Firestore browser calls)

// ── Auth Guard via Session Cookie + localStorage ───────────
function applyBuyerNav(user) {
  window.currentUser = user;
  const nameEl = document.getElementById("nav-username");
  if (nameEl) {
    nameEl.textContent = "👤 " + (user.name || user.email);
  }
}

function checkAuth() {
  const saved = localStorage.getItem("makan_user");
  if (!saved) {
    window.location.href = "login.html";
    return null;
  }
  try {
    const user = JSON.parse(saved);
    applyBuyerNav(user);
    return user;
  } catch (e) {
    localStorage.removeItem("makan_user");
    window.location.href = "login.html";
    return null;
  }
}

const currentBuyer = checkAuth();

async function verifySessionCookie() {
  try {
    const res = await fetch("/api/auth/session", { credentials: "same-origin" });
    if (res.status === 401) {
      localStorage.removeItem("makan_user");
      window.location.href = "login.html";
      return;
    }
    if (res.ok) {
      const data = await window.safeJson(res);
      if (data && data.ok && data.user) {
        localStorage.setItem("makan_user", JSON.stringify(data.user));
        applyBuyerNav(data.user);
      }
    }
  } catch (_) { }
}

// ── Sign-out helper ───────────────────────────────────────
window.handleLogout = async function () {
  try {
    await fetch("/api/auth/logout", { method: "POST", credentials: "same-origin", keepalive: true });
  } catch (_) { }
  localStorage.removeItem("makan_user");
  window.location.href = "login.html";
};

// -- Buyer-to-Seller Chat (satu chat per buyer) --
let buyerChatPollTimer = null;

function buyerChatKey() {
  const u = window.currentUser || JSON.parse(localStorage.getItem("makan_user") || "null");
  if (!u) return null;
  return String(u.email || u.id || u.name || "").toLowerCase().trim().replace(/\//g, "_") || null;
}

function escapeChatHtml(s) {
  return String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function notifyBuyer(msg, type = "info") {
  if (typeof window.showCartToast === "function") {
    window.showCartToast(msg, type);
  } else {
    console.warn("[Buyer Notice]", msg);
  }
}

function renderBuyerChatMessages(msgs) {
  const box = document.getElementById("buyerChatBody");
  if (!box) return;
  if (!msgs.length) {
    box.innerHTML = `<div style="text-align:center; color:#555; font-size:0.8rem; padding:1rem;">No messages yet. Start a conversation with the restaurant!</div>`;
    return;
  }
  box.innerHTML = msgs.map(m => {
    const isBuyer = m.sender === "buyer";
    const time = m.time ? new Date(m.time).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" }) : "";
    return `
      <div class="flex flex-col ${isBuyer ? "items-end" : "items-start"}">
        <span class="text-[8px] text-gray-500 mb-0.5">${isBuyer ? "YOU" : "RESTAURANT"} · ${time}</span>
        <div class="px-3 py-2 rounded-xl max-w-[80%] text-sm
          ${isBuyer
        ? "bg-gradient-to-r from-[#0284c7] to-[#00f2fe] text-white font-medium rounded-tr-sm shadow-md shadow-cyan-500/20"
        : "bg-white/10 text-white rounded-tl-sm"}">
          ${escapeChatHtml(m.text)}
        </div>
      </div>`;
  }).join("");
  box.scrollTop = box.scrollHeight;
}

async function fetchBuyerChat() {
  try {
    const res = await fetch("/api/chats", { credentials: "same-origin" });
    if (res.status === 401) {
      localStorage.removeItem("makan_user");
      window.location.href = "login.html";
      return;
    }
    if (!res.ok) return;
    const data = await window.safeJson(res);
    const msgs = data?.chat?.messages || [];
    renderBuyerChatMessages(msgs);
  } catch (_) { }
}

window.openBuyerChat = function () {
  const key = buyerChatKey();
  if (!key) { notifyBuyer("Please log in first.", "warning"); return; }
  const user = window.currentUser || {};

  document.getElementById("buyerChatModal").classList.remove("hidden");
  const label = document.getElementById("buyerChatOrderId");
  if (label) label.textContent = user.name || user.email || "";
  window._currentBuyerChatKey = key;
  hideBuyerChatBadge();

  if (buyerChatPollTimer) clearInterval(buyerChatPollTimer);
  fetchBuyerChat();
  buyerChatPollTimer = setInterval(fetchBuyerChat, 3000);
};

window.closeBuyerChat = function () {
  document.getElementById("buyerChatModal").classList.add("hidden");
  if (buyerChatPollTimer) {
    clearInterval(buyerChatPollTimer);
    buyerChatPollTimer = null;
  }
  window._currentBuyerChatKey = null;
};

window.sendBuyerChat = async function () {
  const input = document.getElementById("buyerChatInput");
  const val = input.value.trim();
  const key = window._currentBuyerChatKey || buyerChatKey();
  if (!val || !key) return;
  input.value = "";

  try {
    const res = await fetch("/api/chats", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: val })
    });
    if (res.ok) {
      const data = await window.safeJson(res);
      renderBuyerChatMessages(data?.chat?.messages || []);
    }
  } catch (err) {
    notifyBuyer("Failed to send message.", "error");
  }
};

window.openBuyerChatLatest = function () {
  window.openBuyerChat();
};

// -- Notification polling: pesan baru dari seller ----------
let notifPollTimer = null;

async function checkSellerMessagesOnce() {
  const key = buyerChatKey();
  if (!key) return;
  try {
    const res = await fetch("/api/chats", { credentials: "same-origin" });
    if (!res.ok) return;
    const data = await window.safeJson(res);
    const msgs = data?.chat?.messages || [];
    const lastIsSeller = msgs.length > 0 && msgs[msgs.length - 1].sender === "seller";
    const modalOpen = !document.getElementById("buyerChatModal")?.classList.contains("hidden");
    if (lastIsSeller && !modalOpen) showBuyerChatBadge();
    else hideBuyerChatBadge();
  } catch (_) { }
}

function startSellerMsgNotifier() {
  if (notifPollTimer) clearInterval(notifPollTimer);
  checkSellerMessagesOnce();
  notifPollTimer = setInterval(checkSellerMessagesOnce, 8000);
}

function showBuyerChatBadge() {
  const navBadge = document.getElementById("buyer-chat-badge");
  const fabBadge = document.getElementById("chat-fab-badge");
  if (navBadge) navBadge.classList.remove("hidden");
  if (fabBadge) fabBadge.classList.remove("hidden");
}

function hideBuyerChatBadge() {
  const navBadge = document.getElementById("buyer-chat-badge");
  const fabBadge = document.getElementById("chat-fab-badge");
  if (navBadge) navBadge.classList.add("hidden");
  if (fabBadge) fabBadge.classList.add("hidden");
}

// ── Track Order ───────────────────────────────────────────
window.trackLatestOrder = async function () {
  const user = window.currentUser || JSON.parse(localStorage.getItem("makan_user") || "null");
  if (!user) {
    notifyBuyer("Please log in first.", "warning");
    return;
  }

  try {
    const res = await fetch("/api/orders?limit=1", { credentials: "same-origin" });
    if (res.status === 401) {
      localStorage.removeItem("makan_user");
      window.location.href = "login.html";
      return;
    }
    const data = await window.safeJson(res);
    const orders = data?.orders || [];
    if (!orders.length) {
      notifyBuyer("No orders found yet.", "info");
      return;
    }
    const latest = orders[0];
    if (typeof window._wadTrackOrder === "function") {
      window._wadTrackOrder(latest.id);
    } else if (typeof window.trackLatestOrderInChat === "function") {
      window.trackLatestOrderInChat();
    }
  } catch (_) {
    notifyBuyer("Could not load latest order.", "error");
  }
};

window.addEventListener("load", () => {
  verifySessionCookie();
  startSellerMsgNotifier();
});
