// seller.js — Seller Dashboard cookie-authenticated API logic (no direct Firestore browser calls)

// ── In-page Toast & Confirm Helpers (ZAP/HUD safe) ────────
function showSellerToast(message, type = "info") {
  const existing = document.getElementById("seller-toast");
  if (existing) existing.remove();

  const colors = {
    success: { bg: "rgba(16, 185, 129, 0.92)", border: "#34d399", text: "#ffffff" },
    error:   { bg: "rgba(239, 68, 68, 0.94)",  border: "#f87171", text: "#ffffff" },
    warning: { bg: "rgba(245, 158, 11, 0.94)", border: "#fbbf24", text: "#030717" },
    info:    { bg: "rgba(2, 132, 199, 0.94)",  border: "#00f2fe", text: "#ffffff" }
  };
  const c = colors[type] || colors.info;

  const toast = document.createElement("div");
  toast.id = "seller-toast";
  toast.style.cssText = `
    position: fixed; bottom: 24px; right: 24px; z-index: 9999;
    background: ${c.bg}; color: ${c.text}; border: 1px solid ${c.border};
    padding: 0.75rem 1.1rem; border-radius: 12px; font-size: 0.82rem; font-weight: 700;
    box-shadow: 0 12px 32px rgba(0,0,0,0.45); max-width: 360px;
    backdrop-filter: blur(10px); transition: opacity 0.25s ease, transform 0.25s ease;
  `;
  toast.textContent = message;
  document.body.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = "0";
    toast.style.transform = "translateY(8px)";
    setTimeout(() => toast.remove(), 260);
  }, 3000);
}
window.showSellerToast = showSellerToast;

function showSellerConfirm({ title = "Confirm Action", subtitle = "Please review before continuing", message = "", confirmText = "Confirm", danger = false } = {}) {
  return new Promise((resolve) => {
    const modal     = document.getElementById("sellerConfirmModal");
    const titleEl   = document.getElementById("sellerConfirmTitle");
    const subEl     = document.getElementById("sellerConfirmSub");
    const msgEl     = document.getElementById("sellerConfirmMessage");
    const okBtn     = document.getElementById("sellerConfirmOkBtn");
    const cancelBtn = document.getElementById("sellerConfirmCancelBtn");
    const closeBtn  = document.getElementById("sellerConfirmCloseBtn");

    if (!modal || !okBtn || !cancelBtn) {
      resolve(window.confirm(message));
      return;
    }

    titleEl.textContent = title;
    subEl.textContent   = subtitle;
    msgEl.textContent   = message;
    okBtn.textContent   = confirmText;
    okBtn.style.background = danger
      ? "linear-gradient(135deg, #dc2626, #ef4444)"
      : "";
    okBtn.style.color = danger ? "#ffffff" : "";

    const cleanup = (result) => {
      modal.classList.add("hidden");
      okBtn.onclick = null;
      cancelBtn.onclick = null;
      if (closeBtn) closeBtn.onclick = null;
      modal.onclick = null;
      resolve(result);
    };

    okBtn.onclick     = () => cleanup(true);
    cancelBtn.onclick = () => cleanup(false);
    if (closeBtn) closeBtn.onclick = () => cleanup(false);
    modal.onclick     = (e) => { if (e.target === modal) cleanup(false); };

    modal.classList.remove("hidden");
  });
}

// ── Auth Guard (Seller role required) ─────────────────────
function checkSellerAuth() {
  const saved = localStorage.getItem("makan_user");
  if (!saved) {
    window.location.href = "login.html";
    return null;
  }
  try {
    const user = JSON.parse(saved);
    if (user.role !== "seller" && !user.email.toLowerCase().endsWith("@admin.com")) {
      window.location.href = "index.html";
      return null;
    }
    window.currentUser = user;
    const nameEl = document.getElementById("seller-nav-username");
    if (nameEl) {
      nameEl.textContent = "👤 " + (user.name || user.email);
    }
    return user;
  } catch (e) {
    localStorage.removeItem("makan_user");
    window.location.href = "login.html";
    return null;
  }
}

const currentSeller = checkSellerAuth();

async function verifySellerSessionCookie() {
  try {
    const res = await fetch("/api/auth/session", { credentials: "same-origin" });
    if (res.status === 401) {
      localStorage.removeItem("makan_user");
      window.location.href = "login.html";
      return false;
    }
    if (res.ok) {
      const data = await window.safeJson(res);
      if (!data?.user || data.user.role !== "seller") {
        window.location.href = "index.html";
        return false;
      }
      localStorage.setItem("makan_user", JSON.stringify(data.user));
      window.currentUser = data.user;
    }
    return true;
  } catch (_) {
    return true;
  }
}

// ── Sign-out ──────────────────────────────────────────────
window.handleLogout = async function() {
  try {
    await fetch("/api/auth/logout", { method: "POST", credentials: "same-origin", keepalive: true });
  } catch (_) {}
  localStorage.removeItem("makan_user");
  window.location.href = "login.html";
};

// ── Inventory ─────────────────────────────────────────────
let menuData = [];

window.toggleModal = function() {
  document.getElementById("menuModal").classList.toggle("hidden");
};

window.saveNewMenu = async function() {
  const name  = document.getElementById("newName").value.trim();
  const price = parseInt(document.getElementById("newPrice").value);
  const stock = parseInt(document.getElementById("newStock").value);
  const emoji = document.getElementById("newEmoji").value || "🍛";
  const tags  = document.getElementById("newTags").value.split(",").map(t => t.trim()).filter(Boolean);

  if (!name || isNaN(price) || price < 0 || isNaN(stock) || stock < 0) {
    showSellerToast("Please fill in all fields correctly!", "warning");
    return;
  }

  try {
    const res = await fetch("/api/products", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, price, stock, emoji, tags })
    });
    const data = await window.safeJson(res);
    if (res.status === 401) { localStorage.removeItem("makan_user"); window.location.href = "login.html"; return; }
    if (!res.ok || !data.ok) throw new Error(data.error || "Failed to add menu item");

    showSellerToast("Menu item added successfully!", "success");
    window.toggleModal();
    document.getElementById("newName").value = "";
    document.getElementById("newPrice").value = "";
    document.getElementById("newStock").value = "";
    document.getElementById("newEmoji").value = "";
    document.getElementById("newTags").value = "";
    await fetchInventoryOnce();
  } catch (err) {
    showSellerToast("Failed to add menu item: " + err.message, "error");
  }
};

let inventoryPollTimer = null;
async function fetchInventoryOnce() {
  try {
    const res = await fetch("/api/products", { credentials: "same-origin" });
    if (res.status === 401) { localStorage.removeItem("makan_user"); window.location.href = "login.html"; return; }
    if (!res.ok) return;
    const data = await window.safeJson(res);
    menuData = data?.items || [];
    renderInventory();
  } catch (err) {
    console.error("Error loading products:", err);
  }
}

function loadInventory() {
  fetchInventoryOnce();
  if (inventoryPollTimer) clearInterval(inventoryPollTimer);
  inventoryPollTimer = setInterval(fetchInventoryOnce, 8000);
}

window.closeEditMenuModal = function() {
  const modal = document.getElementById("editMenuModal");
  if (modal) modal.classList.add("hidden");
  const msgEl = document.getElementById("edit-menu-msg");
  if (msgEl) msgEl.style.display = "none";
};

function showEditMenuMsg(msg, isError = true) {
  const el = document.getElementById("edit-menu-msg");
  if (!el) return;
  el.textContent = msg;
  el.style.display = "block";
  el.style.background = isError ? "rgba(239,68,68,0.12)" : "rgba(34,197,94,0.12)";
  el.style.border     = isError ? "1px solid rgba(239,68,68,0.35)" : "1px solid rgba(34,197,94,0.35)";
  el.style.color      = isError ? "#f87171" : "#4ade80";
}

window.editStock = function(id) {
  const item = menuData.find(m => m.id === id);
  if (!item) {
    showSellerToast("Menu item not found.", "error");
    return;
  }

  document.getElementById("editMenuId").value     = item.id;
  document.getElementById("editName").value       = item.name || "";
  document.getElementById("editPrice").value      = item.price ?? 0;
  document.getElementById("editStockInput").value = item.stock ?? 0;
  document.getElementById("editEmoji").value      = item.emoji || "🍽️";
  document.getElementById("editTags").value       = Array.isArray(item.tags) ? item.tags.join(", ") : "";

  const msgEl = document.getElementById("edit-menu-msg");
  if (msgEl) msgEl.style.display = "none";

  document.getElementById("editMenuModal").classList.remove("hidden");
  document.getElementById("editStockInput")?.focus();
};

window.saveEditedMenu = async function() {
  const id    = document.getElementById("editMenuId").value;
  const name  = document.getElementById("editName").value.trim();
  const price = parseInt(document.getElementById("editPrice").value, 10);
  const stock = parseInt(document.getElementById("editStockInput").value, 10);
  const emoji = document.getElementById("editEmoji").value.trim() || "🍽️";
  const tags  = document.getElementById("editTags").value.split(",").map(t => t.trim()).filter(Boolean);
  const btn   = document.getElementById("saveEditMenuBtn");

  if (!id) return;
  if (!name) { showEditMenuMsg("Please enter an item name."); return; }
  if (isNaN(price) || price < 0) { showEditMenuMsg("Price must be 0 or greater."); return; }
  if (isNaN(stock) || stock < 0) { showEditMenuMsg("Stock must be 0 or greater."); return; }

  if (btn) { btn.disabled = true; btn.textContent = "Saving..."; }
  try {
    const res = await fetch(`/api/products?id=${encodeURIComponent(id)}`, {
      method: "PUT",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, name, price, stock, emoji, tags })
    });
    const data = await window.safeJson(res);
    if (res.status === 401) { localStorage.removeItem("makan_user"); window.location.href = "login.html"; return; }
    if (!res.ok || !data.ok) throw new Error(data.error || "Failed to update item");

    window.closeEditMenuModal();
    showSellerToast(`Updated "${name}" (Stock: ${stock})`, "success");
    await fetchInventoryOnce();
  } catch (err) {
    showEditMenuMsg("Failed to update item: " + err.message);
    showSellerToast("Failed to update item: " + err.message, "error");
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = "Save Changes"; }
  }
};

window.deleteProduct = async function(id) {
  const item = menuData.find(m => m.id === id);
  if (!item) return;

  const confirmed = await showSellerConfirm({
    title: "Delete Menu Item",
    subtitle: "This action cannot be undone",
    message: `Delete "${item.name}" from the menu?\n\nThis will permanently remove the product from the database.`,
    confirmText: "Delete",
    danger: true
  });
  if (!confirmed) return;

  try {
    const res = await fetch(`/api/products?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
      credentials: "same-origin"
    });
    const data = await window.safeJson(res);
    if (res.status === 401) { localStorage.removeItem("makan_user"); window.location.href = "login.html"; return; }
    if (!res.ok || !data.ok) throw new Error(data.error || "Failed to delete product");

    showSellerToast(`Deleted "${item.name}"`, "success");
    await fetchInventoryOnce();
  } catch (err) {
    showSellerToast("Failed to delete product: " + err.message, "error");
  }
};

function renderInventory() {
  const tbody = document.getElementById("inventory-body");
  if (!tbody) return;

  let lowStock = 0, outOfStock = 0;

  tbody.innerHTML = menuData.map(item => {
    if (item.stock === 0)       outOfStock++;
    else if (item.stock <= 5)   lowStock++;

    return `
      <tr class="table-row">
        <td class="p-3 text-sm font-medium text-white">${item.emoji || "🍽️"} ${item.name}</td>
        <td class="p-3 text-sm text-gray-400">${(item.tags || []).join(", ")}</td>
        <td class="p-3 text-sm text-right font-medium text-cyan-400 font-semibold">Rp ${(item.price || 0).toLocaleString()}</td>
        <td class="p-3 text-sm text-center">
          ${item.stock === 0
            ? '<span class="badge-low">OUT</span>'
            : item.stock <= 5
              ? `<span class="badge-low">${item.stock}</span>`
              : item.stock}
        </td>
        <td class="p-3 text-right">
          <div class="flex items-center justify-end gap-1.5 flex-wrap">
            <button onclick="editStock('${item.id}')"
              class="btn-edit"
              title="Edit stock ${item.name}">
              Edit
            </button>
            <button onclick="deleteProduct('${item.id}')"
              class="btn-delete-product"
              title="Delete ${item.name}">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                <polyline points="3 6 5 6 21 6"></polyline>
                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
              </svg>
              Delete
            </button>
          </div>
        </td>
      </tr>`;
  }).join("");

  const totalEl = document.getElementById("total-items");
  const lowEl   = document.getElementById("low-stock-count");
  const outEl   = document.getElementById("out-of-stock-count");

  if (totalEl) totalEl.innerText = menuData.length;
  if (lowEl)   lowEl.innerText   = lowStock;
  if (outEl)   outEl.innerText   = outOfStock;
}

// ── Orders (Grouped by Customer) ──────────────────────────
window.activeOrders = {};
window.allIncomingOrders = [];
window.ordersSearchQuery = "";
window.ordersActiveFilter = "all";
window.customerAccordionState = {}; // customerKey -> boolean (true: open, false: closed)

function normalizeOrderStatus(rawStatus) {
  const s = (rawStatus || "Processing").toLowerCase().trim();
  if (s === "processing" || s === "pending" || s === "paid") return "pending";
  if (s === "preparing") return "preparing";
  if (s === "on the way" || s === "ready" || s === "shipping") return "ontheway";
  if (s === "delivered" || s === "selesai" || s === "completed") return "completed";
  if (s === "cancelled" || s === "rejected" || s === "batal") return "rejected";
  return "pending";
}

function getCustomerInfo(order) {
  let name = (order.customerName || order.userName || "").trim();
  let email = (order.customerEmail || order.userEmail || "").trim();
  let id = (order.customerId || order.userId || "").trim();

  if (!name && email) {
    const localPart = email.split('@')[0];
    name = localPart.charAt(0).toUpperCase() + localPart.slice(1);
  }
  if (!name && order.location?.address) {
    const parts = order.location.address.split(',');
    name = parts[0].trim();
  }
  if (!name) {
    name = "Customer #" + (order.id ? order.id.slice(-4).toUpperCase() : "GUEST");
  }

  const key = (email || id || name).toLowerCase().trim();

  // Generate 1-2 letter initials
  const initials = name.split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map(w => w[0].toUpperCase())
    .join('') || "👤";

  return { key, name, email, initials };
}

function toOrderDate(timestamp) {
  if (!timestamp) return null;
  if (typeof timestamp.toDate === "function") return timestamp.toDate();
  if (timestamp.seconds) return new Date(timestamp.seconds * 1000);
  if (typeof timestamp === "number" || typeof timestamp === "string") {
    const d = new Date(timestamp);
    return isNaN(d.getTime()) ? null : d;
  }
  return null;
}

function formatOrderDate(timestamp) {
  const date = toOrderDate(timestamp);
  if (!date) return "Recent";
  
  const now = new Date();
  const diffMinutes = Math.floor((now - date) / 60000);
  if (diffMinutes < 1) return "Just now";
  if (diffMinutes < 60) return `${diffMinutes}m ago`;
  
  return date.toLocaleString('en-US', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit'
  });
}

function renderStatusBadge(status) {
  const norm = normalizeOrderStatus(status);
  if (norm === "pending") {
    return `<span class="status-badge status-processing"><span class="orders-live-dot" style="margin-right:5px;background:#a5b4fc;"></span>Processing</span>`;
  } else if (norm === "preparing") {
    return `<span class="status-badge status-preparing">👨‍🍳 Preparing</span>`;
  } else if (norm === "ontheway") {
    return `<span class="status-badge status-onway">🛵 On the Way</span>`;
  } else if (norm === "completed") {
    return `<span class="status-badge status-delivered">✅ Delivered</span>`;
  } else if (norm === "rejected") {
    return `<span class="status-badge status-cancelled">✕ Rejected</span>`;
  }
  return `<span class="status-badge status-processing">${status || "Processing"}</span>`;
}

function renderActionButtons(order) {
  const norm = normalizeOrderStatus(order.status);
  const orderId = order.id;

  let html = `<div class="order-actions-group">`;

  // Always offer Chat Buyer button
  html += `
    <button type="button" onclick="openChatModal('${orderId}')"
      class="action-btn-chat" title="Chat Buyer">
      💬
    </button>`;

  // Always offer Print Receipt button
  html += `
    <button type="button" onclick="openReceiptModal('${orderId}')"
      class="action-btn-receipt" title="View & Print Receipt">
      🧾
    </button>`;

  if (norm === "pending") {
    html += `
      <button type="button" onclick="rejectOrder('${orderId}')"
        class="action-btn action-btn-reject" title="Reject this order">
        ✕ Reject
      </button>
      <button type="button" onclick="updateOrderStatus('${orderId}','Preparing')"
        class="action-btn action-btn-accept" title="Accept and start preparing">
        ✓ Accept & Prepare
      </button>`;
  } else if (norm === "preparing") {
    html += `
      <button type="button" onclick="rejectOrder('${orderId}')"
        class="action-btn action-btn-reject" title="Cancel/Reject this order">
        ✕ Cancel
      </button>
      <button type="button" onclick="updateOrderStatus('${orderId}','On the Way')"
        class="action-btn action-btn-ship" title="Mark order as ready and dispatch driver">
        🛵 Ready & Ship It
      </button>`;
  } else if (norm === "ontheway") {
    html += `
      <button type="button" onclick="openTrackerModal('${orderId}')"
        class="action-btn-track" title="Track driver live coordinates">
        📍 Track GPS
      </button>
      <button type="button" onclick="updateOrderStatus('${orderId}','Delivered')"
        class="action-btn action-btn-finish" title="Mark order as completed/delivered">
        ✓ Mark Completed
      </button>`;
  } else if (norm === "completed") {
    html += `<span class="status-badge status-delivered">Completed ✓</span>`;
  } else if (norm === "rejected") {
    html += `<span class="status-badge status-cancelled">Rejected ✕</span>`;
  }

  html += `</div>`;
  return html;
}

// ── Receipt / Payment Slip ────────────────────────────
window.openReceiptModal = function(orderId) {
  const order = window.activeOrders[orderId];
  if (!order) { showSellerToast("Order data not found.", "error"); return; }

  const modal = document.getElementById("receiptModal");
  if (!modal) return;

  // Populate receipt content
  _buildReceiptHTML(order);
  modal.classList.remove("hidden");
  if (window.logActivity) window.logActivity("view_receipt", { orderId, totalPrice: order.totalPrice || 0 });
};

window.closeReceiptModal = function() {
  const modal = document.getElementById("receiptModal");
  if (modal) modal.classList.add("hidden");
};

function _buildReceiptHTML(order) {
  const now = new Date();
  const dateStr = now.toLocaleDateString("en-US", {
    weekday: "long", year: "numeric", month: "long", day: "numeric"
  });
  const timeStr = now.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", second: "2-digit" });

  const orderId     = (order.id || "").slice(-8).toUpperCase();
  const items       = order.items || [];
  const totalPrice  = order.totalPrice || items.reduce((s, i) => s + ((i.price||0)*(i.quantity||1)), 0);
  const address     = order.location?.address || "No address";
  const notes       = order.notes || order.location?.details || "";
  const payMethod   = order.method || order.paymentMethod || "QRIS";
  const customerName = (order.customerName || order.userName || "Customer").trim();
  const customerEmail= (order.customerEmail || order.userEmail || "");
  const status      = order.status || "Processing";

  // Prepare order timestamp
  let orderTimestamp = "";
  const parsedTs = toOrderDate(order.timestamp);
  if (parsedTs) {
    orderTimestamp = parsedTs.toLocaleString("en-US", { day:"numeric", month:"short", year:"numeric", hour:"2-digit", minute:"2-digit" });
  } else {
    orderTimestamp = dateStr;
  }

  const subtotal   = items.reduce((s, i) => s + ((i.price||0)*(i.quantity||1)), 0);
  const taxRate    = 0; // Change here if tax applies
  const taxAmount  = Math.round(subtotal * taxRate);
  const grandTotal = subtotal + taxAmount;

  // Status label
  const statusLabels = {
    pending: "⏳ Awaiting Confirmation",
    preparing: "👨‍🍳 Being Prepared",
    ontheway: "🛵 On the Way",
    completed: "✅ Completed / Delivered",
    rejected: "❌ Cancelled"
  };
  const normStatus = normalizeOrderStatus(status);
  const statusLabel = statusLabels[normStatus] || status;

  // Build items rows
  const itemsHTML = items.length > 0
    ? items.map(item => {
        const subtotalItem = (item.price||0) * (item.quantity||1);
        return `
          <tr class="receipt-item-row">
            <td class="receipt-td-name">${item.emoji||"🍽️"} ${item.name}</td>
            <td class="receipt-td-qty">${item.quantity}x</td>
            <td class="receipt-td-price">Rp ${(item.price||0).toLocaleString("en-US")}</td>
            <td class="receipt-td-subtotal">Rp ${subtotalItem.toLocaleString("en-US")}</td>
          </tr>`;
      }).join("")
    : `<tr><td colspan="4" style="text-align:center; color:#999; padding:8px 0; font-style:italic;">No items</td></tr>`;

  const receiptHTML = `
    <div class="receipt-wrapper" id="receipt-printable">
      <!-- Store Header -->
      <div class="receipt-store-header">
        <div class="receipt-logo-text">🍽️ makan.ai</div>
        <div class="receipt-store-tagline">Online Food Ordering Platform</div>
        <div class="receipt-store-contact">support@makan.ai · makan.ai</div>
        <div class="receipt-divider-dashed"></div>
      </div>

      <!-- Receipt Title -->
      <div class="receipt-title-block">
        <span class="receipt-title-label">PAYMENT RECEIPT</span>
        <div class="receipt-order-id">#${orderId}</div>
      </div>

      <div class="receipt-divider-dashed"></div>

      <!-- Order Info -->
      <table class="receipt-info-table">
        <tr>
          <td class="receipt-info-label">Order Date</td>
          <td class="receipt-info-colon">:</td>
          <td class="receipt-info-value">${orderTimestamp}</td>
        </tr>
        <tr>
          <td class="receipt-info-label">Print Date</td>
          <td class="receipt-info-colon">:</td>
          <td class="receipt-info-value">${dateStr}</td>
        </tr>
        <tr>
          <td class="receipt-info-label">Print Time</td>
          <td class="receipt-info-colon">:</td>
          <td class="receipt-info-value">${timeStr}</td>
        </tr>
        <tr>
          <td class="receipt-info-label">Customer</td>
          <td class="receipt-info-colon">:</td>
          <td class="receipt-info-value">${customerName}${customerEmail ? ` (${customerEmail})` : ""}</td>
        </tr>
        <tr>
          <td class="receipt-info-label">Address</td>
          <td class="receipt-info-colon">:</td>
          <td class="receipt-info-value">${address}</td>
        </tr>
        ${notes ? `
        <tr>
          <td class="receipt-info-label">Notes</td>
          <td class="receipt-info-colon">:</td>
          <td class="receipt-info-value receipt-notes-val">${notes}</td>
        </tr>` : ""}
        <tr>
          <td class="receipt-info-label">Payment</td>
          <td class="receipt-info-colon">:</td>
          <td class="receipt-info-value"><strong>${payMethod}</strong></td>
        </tr>
        <tr>
          <td class="receipt-info-label">Status</td>
          <td class="receipt-info-colon">:</td>
          <td class="receipt-info-value"><strong>${statusLabel}</strong></td>
        </tr>
      </table>

      <div class="receipt-divider-dashed"></div>

      <!-- Items Table -->
      <div class="receipt-items-title">ORDER DETAILS</div>
      <table class="receipt-items-table">
        <thead>
          <tr class="receipt-items-thead">
            <th class="receipt-th-name">Item</th>
            <th class="receipt-th-qty">Qty</th>
            <th class="receipt-th-price">Price</th>
            <th class="receipt-th-subtotal">Subtotal</th>
          </tr>
        </thead>
        <tbody>
          ${itemsHTML}
        </tbody>
      </table>

      <div class="receipt-divider-dashed"></div>

      <!-- Totals -->
      <table class="receipt-totals-table">
        <tr>
          <td class="receipt-total-label">Subtotal</td>
          <td class="receipt-total-value">Rp ${subtotal.toLocaleString("en-US")}</td>
        </tr>
        ${taxAmount > 0 ? `
        <tr>
          <td class="receipt-total-label">Tax (${taxRate*100}%)</td>
          <td class="receipt-total-value">Rp ${taxAmount.toLocaleString("en-US")}</td>
        </tr>` : ""}
        <tr>
          <td class="receipt-total-label">Delivery Fee</td>
          <td class="receipt-total-value">Rp 0</td>
        </tr>
      </table>

      <div class="receipt-grand-total-row">
        <span class="receipt-grand-label">TOTAL</span>
        <span class="receipt-grand-amount">Rp ${grandTotal.toLocaleString("en-US")}</span>
      </div>

      <div class="receipt-payment-row">
        <span>Payment Method</span>
        <span><strong>${payMethod}</strong></span>
      </div>

      <div class="receipt-divider-dashed"></div>

      <!-- Footer -->
      <div class="receipt-footer">
        <div class="receipt-footer-emoji">🙏</div>
        <div class="receipt-footer-thanks">Thank you for your order!</div>
        <div class="receipt-footer-sub">Delicious food, best service.</div>
        <div class="receipt-footer-brand">— makan.ai —</div>
        <div class="receipt-barcode-visual">
          ||||| || ||||| | || ||||| || ||| ||||
        </div>
        <div class="receipt-barcode-num">${orderId}</div>
      </div>
    </div>
  `;

  const container = document.getElementById("receipt-content-area");
  if (container) container.innerHTML = receiptHTML;
}

window.printReceipt = function() {
  const printContent = document.getElementById("receipt-printable");
  if (!printContent) return;

  const receiptDocHtml = `
    <!DOCTYPE html>
    <html lang="id">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width,initial-scale=1">
      <title>Payment Receipt - makan.ai</title>
      <style>
        * { margin:0; padding:0; box-sizing:border-box; }
        body {
          font-family: 'Courier New', Courier, monospace;
          background: #fff;
          color: #111;
          font-size: 13px;
          padding: 0;
        }
        .receipt-wrapper {
          width: 320px;
          margin: 0 auto;
          padding: 18px 16px;
          background: #fff;
        }
        .receipt-store-header { text-align: center; margin-bottom: 10px; }
        .receipt-logo-text { font-size: 20px; font-weight: 900; letter-spacing: -0.5px; margin-bottom: 2px; }
        .receipt-store-tagline { font-size: 10px; color: #555; margin-bottom: 2px; }
        .receipt-store-contact { font-size: 9px; color: #888; }
        .receipt-title-block { text-align: center; margin: 8px 0; }
        .receipt-title-label { font-size: 11px; font-weight: 900; letter-spacing: 2px; display: block; }
        .receipt-order-id { font-size: 18px; font-weight: 900; letter-spacing: 1px; margin-top: 2px; }
        .receipt-divider-dashed { border: none; border-top: 1px dashed #bbb; margin: 8px 0; }
        .receipt-info-table { width: 100%; border-collapse: collapse; font-size: 11px; margin: 4px 0; }
        .receipt-info-label { color: #555; padding: 2px 0; vertical-align: top; white-space: nowrap; width: 95px; }
        .receipt-info-colon { padding: 2px 4px; vertical-align: top; }
        .receipt-info-value { color: #111; padding: 2px 0; vertical-align: top; word-break: break-word; }
        .receipt-notes-val { font-style: italic; color: #555; }
        .receipt-items-title { font-weight: 900; font-size: 10px; letter-spacing: 1.5px; text-align: center; margin: 6px 0 4px; }
        .receipt-items-table { width: 100%; border-collapse: collapse; font-size: 11px; }
        .receipt-items-thead th { border-bottom: 1px solid #ccc; padding: 3px 0; font-weight: 900; font-size: 10px; text-align: left; }
        .receipt-th-name { width: 44%; }
        .receipt-th-qty { width: 10%; text-align: center; }
        .receipt-th-price { width: 22%; text-align: right; }
        .receipt-th-subtotal { width: 24%; text-align: right; }
        .receipt-item-row td { padding: 3px 0; vertical-align: top; }
        .receipt-td-qty { text-align: center; }
        .receipt-td-price { text-align: right; white-space: nowrap; }
        .receipt-td-subtotal { text-align: right; white-space: nowrap; font-weight: 700; }
        .receipt-totals-table { width: 100%; border-collapse: collapse; font-size: 11px; margin: 4px 0; }
        .receipt-totals-table tr td { padding: 2px 0; }
        .receipt-total-label { color: #555; }
        .receipt-total-value { text-align: right; }
        .receipt-grand-total-row {
          display: flex; justify-content: space-between; align-items: center;
          border-top: 2px solid #111; border-bottom: 2px solid #111;
          margin: 6px 0; padding: 5px 0; font-weight: 900; font-size: 15px;
        }
        .receipt-payment-row {
          display: flex; justify-content: space-between; font-size: 11px; color: #555; margin-top: 4px;
        }
        .receipt-footer { text-align: center; margin-top: 10px; }
        .receipt-footer-emoji { font-size: 18px; }
        .receipt-footer-thanks { font-weight: 900; font-size: 12px; margin-top: 4px; }
        .receipt-footer-sub { font-size: 10px; color: #777; margin-top: 2px; }
        .receipt-footer-brand { font-size: 11px; font-weight: 700; margin-top: 4px; letter-spacing: 1px; }
        .receipt-barcode-visual {
          font-family: 'Courier New', monospace; font-size: 9px; letter-spacing: 2px;
          margin-top: 10px; color: #333; word-spacing: -2px;
        }
        .receipt-barcode-num { font-size: 9px; color: #888; letter-spacing: 3px; margin-top: 2px; }
        @media print {
          body { background: #fff !important; }
          .receipt-wrapper { width: 100%; }
        }
      </style>
    </head>
    <body>
      ${printContent.outerHTML}
    </body>
    </html>
  `;

  const printWindow = window.open("", "_blank", "width=420,height=700");
  if (printWindow) {
    printWindow.document.write(receiptDocHtml);
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => { printWindow.print(); }, 400);
    return;
  }

  // Fallback via hidden iframe if popups are blocked (e.g. OWASP ZAP / HUD)
  const oldFrame = document.getElementById("receipt-print-iframe");
  if (oldFrame) oldFrame.remove();
  const iframe = document.createElement("iframe");
  iframe.id = "receipt-print-iframe";
  iframe.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0;";
  document.body.appendChild(iframe);
  iframe.contentDocument.open();
  iframe.contentDocument.write(receiptDocHtml);
  iframe.contentDocument.close();
  setTimeout(() => {
    iframe.contentWindow.focus();
    iframe.contentWindow.print();
  }, 400);
};

window.toggleCustomerGroup = function(customerKey) {
  const current = window.customerAccordionState[customerKey] !== false; // default true
  window.customerAccordionState[customerKey] = !current;
  renderCustomerOrders();
};

window.setOrdersFilter = function(filterName) {
  window.ordersActiveFilter = filterName;

  // Update tab buttons
  document.querySelectorAll(".orders-tab-btn").forEach(btn => {
    btn.classList.toggle("active", btn.getAttribute("data-filter") === filterName);
  });

  // Update summary card highlight
  document.querySelectorAll(".orders-summary-card").forEach(card => {
    card.classList.remove("active-filter");
  });
  const activeCard = document.getElementById(`summary-card-${filterName}`);
  if (activeCard) activeCard.classList.add("active-filter");

  renderCustomerOrders();
};

window.handleOrdersSearch = function(query) {
  window.ordersSearchQuery = (query || "").trim().toLowerCase();
  const clearBtn = document.getElementById("orders-search-clear");
  if (clearBtn) clearBtn.style.display = window.ordersSearchQuery ? "flex" : "none";
  renderCustomerOrders();
};

window.clearOrdersSearch = function() {
  const input = document.getElementById("orders-search-input");
  const clearBtn = document.getElementById("orders-search-clear");
  if (input) input.value = "";
  if (clearBtn) clearBtn.style.display = "none";
  window.ordersSearchQuery = "";
  renderCustomerOrders();
};

window.rejectOrder = async function(orderId) {
  const confirmed = await showSellerConfirm({
    title: "Reject Order",
    subtitle: "Customer will see the rejected status",
    message: "Are you sure you want to reject/cancel this order?",
    confirmText: "Reject Order",
    danger: true
  });
  if (!confirmed) return;
  await window.updateOrderStatus(orderId, "Rejected");
};

function renderCustomerOrders() {
  const container = document.getElementById("customer-orders-container");
  if (!container) return;

  const orders = window.allIncomingOrders || [];

  // Compute overall status counts
  const counts = { total: orders.length, pending: 0, preparing: 0, ontheway: 0, completed: 0, rejected: 0 };
  orders.forEach(o => {
    const norm = normalizeOrderStatus(o.status);
    if (counts[norm] !== undefined) counts[norm]++;
  });

  // Update summary numbers
  const totalEl     = document.getElementById("orders-count-total");
  const pendingEl   = document.getElementById("orders-count-pending");
  const preparingEl = document.getElementById("orders-count-preparing");
  const onthewayEl  = document.getElementById("orders-count-ontheway");
  const completedEl = document.getElementById("orders-count-completed");
  const newBadgeEl  = document.getElementById("orders-badge-new");

  if (totalEl)     totalEl.innerText     = counts.total;
  if (pendingEl)   pendingEl.innerText   = counts.pending;
  if (preparingEl) preparingEl.innerText = counts.preparing;
  if (onthewayEl)  onthewayEl.innerText  = counts.ontheway;
  if (completedEl) completedEl.innerText = counts.completed;
  if (newBadgeEl)  newBadgeEl.style.display = counts.pending > 0 ? "inline-block" : "none";

  // Update tab counts
  const tabAll       = document.getElementById("tab-count-all");
  const tabPending   = document.getElementById("tab-count-pending");
  const tabPreparing = document.getElementById("tab-count-preparing");
  const tabOntheway  = document.getElementById("tab-count-ontheway");
  const tabCompleted = document.getElementById("tab-count-completed");
  const tabRejected  = document.getElementById("tab-count-rejected");

  if (tabAll)       tabAll.innerText       = counts.total;
  if (tabPending)   tabPending.innerText   = counts.pending;
  if (tabPreparing) tabPreparing.innerText = counts.preparing;
  if (tabOntheway)  tabOntheway.innerText  = counts.ontheway;
  if (tabCompleted) tabCompleted.innerText = counts.completed;
  if (tabRejected)  tabRejected.innerText  = counts.rejected;

  // Group orders by Customer
  const customerMap = new Map();
  orders.forEach(order => {
    const info = getCustomerInfo(order);
    if (!customerMap.has(info.key)) {
      customerMap.set(info.key, {
        key: info.key,
        name: info.name,
        email: info.email,
        initials: info.initials,
        orders: [],
        latestTimestamp: 0,
        hasPending: false
      });
    }
    const group = customerMap.get(info.key);
    group.orders.push(order);
    const tsObj = toOrderDate(order.timestamp);
    const ts = tsObj ? Math.floor(tsObj.getTime() / 1000) : 0;
    if (ts > group.latestTimestamp) group.latestTimestamp = ts;
    if (normalizeOrderStatus(order.status) === "pending") group.hasPending = true;
  });

  const query = (window.ordersSearchQuery || "").toLowerCase();
  const filter = window.ordersActiveFilter || "all";

  // Filter groups
  const filteredGroups = [];
  customerMap.forEach(group => {
    // Filter matching orders inside group
    const matchingOrders = group.orders.filter(order => {
      // 1. Status Filter
      if (filter !== "all") {
        const norm = normalizeOrderStatus(order.status);
        if (norm !== filter) return false;
      }

      // 2. Search Query Filter
      if (query) {
        const orderIdMatch   = (order.id || "").toLowerCase().includes(query);
        const nameMatch      = group.name.toLowerCase().includes(query);
        const emailMatch     = group.email.toLowerCase().includes(query);
        const addressMatch   = (order.location?.address || "").toLowerCase().includes(query);
        const itemsMatch     = (order.items || []).some(item => (item.name || "").toLowerCase().includes(query));
        const statusMatch    = (order.status || "").toLowerCase().includes(query);
        if (!orderIdMatch && !nameMatch && !emailMatch && !addressMatch && !itemsMatch && !statusMatch) {
          return false;
        }
      }

      return true;
    });

    if (matchingOrders.length > 0) {
      filteredGroups.push({
        ...group,
        displayOrders: matchingOrders
      });
    }
  });

  // Sort groups: customers with pending orders first, then by latest order timestamp
  filteredGroups.sort((a, b) => {
    if (a.hasPending && !b.hasPending) return -1;
    if (!a.hasPending && b.hasPending) return 1;
    return b.latestTimestamp - a.latestTimestamp;
  });

  // Empty state handling
  if (filteredGroups.length === 0) {
    const isSearching = query.length > 0;
    const isFiltered = filter !== "all";
    container.innerHTML = `
      <div class="orders-empty-state">
        <div class="orders-empty-icon">${isSearching ? "🔍" : isFiltered ? "📋" : "🍽️"}</div>
        <div class="text-white/80 font-bold text-sm">
          ${isSearching
            ? `No orders found matching "${window.ordersSearchQuery}"`
            : isFiltered
              ? `No ${filter} orders found`
              : "No incoming orders yet"}
        </div>
        <div class="text-white/40 text-xs mt-1">
          ${isSearching || isFiltered
            ? `<button onclick="setOrdersFilter('all'); clearOrdersSearch();" class="text-cyan-400 hover:underline mt-2 inline-block">Reset search & filters</button>`
            : "When buyers place food orders, they will appear here grouped by customer in real-time."}
        </div>
      </div>`;
    return;
  }

  // Render Groups
  container.innerHTML = filteredGroups.map(group => {
    // Accordion state: default open if undefined
    const isOpen = window.customerAccordionState[group.key] !== false;
    const totalGroupOrders = group.orders.length;
    const displayCount = group.displayOrders.length;
    const latestOrder = group.orders[0];
    const latestTimeStr = formatOrderDate(latestOrder.timestamp);

    // Summary of statuses for this customer
    const customerStatusCounts = {};
    group.orders.forEach(o => {
      const norm = normalizeOrderStatus(o.status);
      customerStatusCounts[norm] = (customerStatusCounts[norm] || 0) + 1;
    });

    let statusPills = [];
    if (customerStatusCounts.pending)   statusPills.push(`<span class="status-badge status-processing text-[10px] py-0.5">${customerStatusCounts.pending} Pending</span>`);
    if (customerStatusCounts.preparing) statusPills.push(`<span class="status-badge status-preparing text-[10px] py-0.5">${customerStatusCounts.preparing} Preparing</span>`);
    if (customerStatusCounts.ontheway)  statusPills.push(`<span class="status-badge status-onway text-[10px] py-0.5">${customerStatusCounts.ontheway} On the Way</span>`);
    if (customerStatusCounts.completed) statusPills.push(`<span class="status-badge status-delivered text-[10px] py-0.5">${customerStatusCounts.completed} Done</span>`);
    if (customerStatusCounts.rejected)  statusPills.push(`<span class="status-badge status-cancelled text-[10px] py-0.5">${customerStatusCounts.rejected} Rejected</span>`);

    return `
      <div class="customer-group-card ${group.hasPending ? 'has-pending' : ''}">
        <!-- Customer Card Header -->
        <div class="customer-card-header" onclick="toggleCustomerGroup('${group.key}')">
          <div class="customer-info-left">
            <div class="customer-avatar">${group.initials}</div>
            <div class="customer-details">
              <div class="customer-name-row">
                <span class="customer-name">${group.name}</span>
                <span class="customer-orders-badge">${totalGroupOrders} ${totalGroupOrders > 1 ? 'Orders' : 'Order'}</span>
                ${group.hasPending ? '<span class="orders-new-pill">NEW</span>' : ''}
              </div>
              <div class="customer-meta-sub">
                ${group.email ? `<span>${group.email}</span> · ` : ''}
                <span>Latest: ${latestTimeStr}</span>
              </div>
            </div>
          </div>

          <div class="customer-header-right">
            <div class="flex items-center gap-1.5 flex-wrap">
              ${statusPills.join('')}
            </div>
            <button type="button" class="customer-chevron ${isOpen ? 'open' : ''}" aria-label="Toggle orders">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                <polyline points="6 9 12 15 18 9"></polyline>
              </svg>
            </button>
          </div>
        </div>

        <!-- Customer Orders Body -->
        ${isOpen ? `
          <div class="customer-orders-body">
            ${group.displayOrders.map(order => {
              const norm = normalizeOrderStatus(order.status);
              const orderTime = formatOrderDate(order.timestamp);
              const items = order.items || [];
              const address = order.location?.address || "No address provided";
              const notes = order.notes || order.location?.details || "";
              const paymentMethod = order.method || order.paymentMethod || "QRIS";
              const totalPrice = order.totalPrice || 0;

              return `
                <div class="order-card order-card-${norm}">
                  <!-- Order Top Bar -->
                  <div class="order-top-bar">
                    <div class="flex items-center gap-2">
                      <span class="order-id-badge">#${order.id.slice(-5).toUpperCase()}</span>
                      <span class="text-xs text-white/50">${orderTime}</span>
                    </div>
                    <div class="order-meta-info">
                      <span class="order-payment-pill">💳 ${paymentMethod}</span>
                      ${renderStatusBadge(order.status)}
                    </div>
                  </div>

                  <!-- Order Items List -->
                  <div class="order-items-grid">
                    ${items.length > 0 ? items.map(item => `
                      <div class="order-item-row">
                        <div class="order-item-name-col">
                          <span class="order-item-qty">${item.quantity}x</span>
                          <span>${item.emoji || "🍽️"} ${item.name}</span>
                        </div>
                        <span class="order-item-price">Rp ${((item.price || 0) * (item.quantity || 1)).toLocaleString()}</span>
                      </div>
                    `).join('') : '<div class="text-xs text-white/40 italic">No items listed in order</div>'}
                  </div>

                  <!-- Address & Notes -->
                  <div class="order-details-grid">
                    <div>
                      <div class="order-address-box">
                        <span style="color:#00f2fe; flex-shrink:0;">📍</span>
                        <span>${address}</span>
                      </div>
                      ${notes ? `
                        <div class="order-notes-box">
                          <span>📝</span>
                          <span><strong>Note:</strong> ${notes}</span>
                        </div>
                      ` : ''}
                    </div>
                  </div>

                  <!-- Order Footer & Management Actions -->
                  <div class="order-footer">
                    <div class="order-total-amount">
                      <span>Total:</span>
                      Rp ${totalPrice.toLocaleString()}
                    </div>
                    ${renderActionButtons(order)}
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        ` : ''}
      </div>
    `;
  }).join('');
}

let ordersPollTimer = null;
async function fetchOrdersOnce() {
  try {
    const res = await fetch("/api/orders", { credentials: "same-origin" });
    if (res.status === 401) { localStorage.removeItem("makan_user"); window.location.href = "login.html"; return; }
    if (!res.ok) return;
    const data = await window.safeJson(res);
    const orders = data?.orders || [];
    window.activeOrders = orders.reduce((acc, o) => { acc[o.id] = o; return acc; }, {});
    window.allIncomingOrders = orders;
    renderCustomerOrders();
  } catch (err) {
    console.error("Error loading orders:", err);
  }
}

function loadOrders() {
  fetchOrdersOnce();
  if (ordersPollTimer) clearInterval(ordersPollTimer);
  ordersPollTimer = setInterval(fetchOrdersOnce, 4000);
}

// Attach Search input listener
document.addEventListener("DOMContentLoaded", () => {
  const searchInput = document.getElementById("orders-search-input");
  if (searchInput) {
    searchInput.addEventListener("input", (e) => {
      window.ordersSearchQuery = e.target.value.trim().toLowerCase();
      const clearBtn = document.getElementById("orders-search-clear");
      if (clearBtn) clearBtn.style.display = window.ordersSearchQuery ? "flex" : "none";
      renderCustomerOrders();
    });
  }
});

window.updateOrderStatus = async function(orderId, status) {
  try {
    const res = await fetch(`/api/orders?id=${encodeURIComponent(orderId)}`, {
      method: "PUT",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: orderId, status })
    });
    const data = await window.safeJson(res);
    if (res.status === 401) { localStorage.removeItem("makan_user"); window.location.href = "login.html"; return; }
    if (!res.ok || !data.ok) throw new Error(data.error || "Failed to update status");
    await fetchOrdersOnce();
  } catch (e) {
    console.error("Error updating status:", e);
    showSellerToast("Failed to update status: " + e.message, "error");
  }
};

// ── Seller Chat Modal ─────────────────────────────────────
let modalChatPollTimer = null;
window.currentChatOrderId = null;

function chatKeyForOrder(order) {
  return getCustomerInfo(order).key.replace(/\//g, "_");
}
function chatEsc(s) {
  return String(s ?? "").replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c]));
}
async function sendSellerChatTo(key, order, text) {
  const info = order ? getCustomerInfo(order) : null;
  const res = await fetch(`/api/chats?key=${encodeURIComponent(key)}`, {
    method: "POST",
    credentials: "same-origin",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      key,
      text,
      ...(info ? { buyerName: info.name, buyerEmail: info.email } : {})
    })
  });
  if (res.ok) {
    await fetchAllInboxChats();
  }
}

function renderOrderChatModalMessages(msgs) {
  const box = document.getElementById("chatBody");
  if (!box) return;
  box.innerHTML = msgs.map(m => `
    <div class="flex flex-col ${m.sender === "seller" ? "items-end" : "items-start"}">
      <span class="text-[8px] text-gray-500 mb-0.5">${m.sender.toUpperCase()}</span>
      <div class="px-3 py-2 rounded-xl max-w-[80%] text-sm
        ${m.sender === "seller"
          ? "bg-gradient-to-r from-[#0284c7] to-[#00f2fe] text-white font-medium rounded-tr-sm shadow-sm"
          : "bg-white/10 text-white rounded-tl-sm"}">
        ${chatEsc(m.text)}
      </div>
    </div>`).join("");
  box.scrollTop = box.scrollHeight;
}

window.openChatModal = function(orderId) {
  const order = window.activeOrders[orderId];
  if (!order) return;
  const key = chatKeyForOrder(order);
  document.getElementById("chatModal").classList.remove("hidden");
  document.querySelector(".order-id-label").innerText = `Buyer: ${getCustomerInfo(order).name}`;
  window.currentChatOrderId = orderId;
  window.currentChatKey = key;
  markChatRead(key);

  const loadThread = async () => {
    try {
      const res = await fetch(`/api/chats?key=${encodeURIComponent(key)}`, { credentials: "same-origin" });
      if (!res.ok) return;
      const data = await window.safeJson(res);
      renderOrderChatModalMessages(data?.chat?.messages || []);
    } catch (_) {}
  };

  if (modalChatPollTimer) clearInterval(modalChatPollTimer);
  loadThread();
  modalChatPollTimer = setInterval(loadThread, 3000);
};

window.closeChatModal = function() {
  document.getElementById("chatModal").classList.add("hidden");
  if (modalChatPollTimer) { clearInterval(modalChatPollTimer); modalChatPollTimer = null; }
};

document.getElementById("sendChatBtn")?.addEventListener("click", async () => {
  const input = document.getElementById("chatInput");
  const val   = input.value.trim();
  if (!val || !window.currentChatKey) return;
  input.value = "";
  await sendSellerChatTo(window.currentChatKey, window.activeOrders[window.currentChatOrderId], val);
  const res = await fetch(`/api/chats?key=${encodeURIComponent(window.currentChatKey)}`, { credentials: "same-origin" });
  if (res.ok) {
    const data = await window.safeJson(res);
    renderOrderChatModalMessages(data?.chat?.messages || []);
  }
});

// ── Map Tracker ───────────────────────────────────────────
let driverMarker = null, driverMap = null;
window.currentMapOrderId = null;

window.openTrackerModal = function(orderId) {
  document.getElementById("trackerModal").classList.remove("hidden");
  window.currentMapOrderId = orderId;
  if (window.logActivity) window.logActivity("open_tracker", { orderId });

  const order = window.activeOrders[orderId];
  if (!driverMap) {
    driverMap   = L.map("sellerMap").setView([-6.2849, 107.1706], 15);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png").addTo(driverMap);
    driverMarker = L.marker([-6.2849, 107.1706], { draggable: true }).addTo(driverMap);

    driverMarker.on("dragend", async () => {
      if (!window.currentMapOrderId) return;
      const pos = driverMarker.getLatLng();
      await fetch(`/api/orders?id=${encodeURIComponent(window.currentMapOrderId)}`, {
        method: "PUT",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: window.currentMapOrderId, driverLat: pos.lat, driverLng: pos.lng })
      });
    });
  }

  const lat = order?.driverLat || -6.2849;
  const lng = order?.driverLng || 107.1706;
  driverMarker.setLatLng([lat, lng]);
  driverMap.setView([lat, lng], 15);
  setTimeout(() => driverMap.invalidateSize(), 200);
};

window.closeTrackerModal = function() {
  document.getElementById("trackerModal").classList.add("hidden");
  window.currentMapOrderId = null;
};

// Start loading when page ready
if (currentSeller) {
  verifySellerSessionCookie().then((ok) => {
    if (!ok) return;
    loadInventory();
    loadOrders();
  });
}

// ── Chat Inbox (Seller Private Chat Panel) — satu thread per buyer ──
let inboxPollTimer         = null;
let currentInboxChatKey    = null;
let inboxChatPollTimer     = null;
let inboxChatsCache        = [];

async function fetchAllInboxChats() {
  try {
    const res = await fetch("/api/chats", { credentials: "same-origin" });
    if (!res.ok) return;
    const data = await window.safeJson(res);
    inboxChatsCache = data?.chats || [];
    renderChatInboxSection(inboxChatsCache);
    updateUnreadBadge(inboxChatsCache);
    if (!document.getElementById("chatInboxPanel")?.classList.contains("hidden")) {
      renderInboxConvoList(inboxChatsCache);
    }
  } catch (_) {}
}

function initChatInbox() {
  fetchAllInboxChats();
  if (inboxPollTimer) clearInterval(inboxPollTimer);
  inboxPollTimer = setInterval(fetchAllInboxChats, 5000);
}

function lastMsg(chat) { return (chat.messages || []).at(-1); }

/** Number of buyer messages not yet read by the seller (after sellerReadAt) */
function unreadCount(chat) {
  const readAt = chat.sellerReadAt || 0;
  return (chat.messages || []).filter(m => m.sender === "buyer" && (m.time || 0) > readAt).length;
}

async function markChatRead(key) {
  try {
    await fetch(`/api/chats?key=${encodeURIComponent(key)}`, {
      method: "PUT",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ key })
    });
  } catch (e) { console.error("markChatRead:", e); }
}

let inboxFilter = "all";   // all | unread
let inboxSearch = "";

window.setInboxFilter = function(f) {
  inboxFilter = f;
  document.querySelectorAll(".inbox-filter-btn").forEach(b => {
    const on = b.dataset.f === f;
    b.style.background = on ? "rgba(0,242,254,0.2)" : "rgba(255,255,255,0.05)";
    b.style.color = on ? "#00f2fe" : "rgba(255,255,255,0.55)";
  });
  renderInboxConvoList(inboxChatsCache);
};
window.setInboxSearch = function(v) {
  inboxSearch = (v || "").trim().toLowerCase();
  renderInboxConvoList(inboxChatsCache);
};
window.markAllInboxRead = async function() {
  await fetch("/api/chats", {
    method: "PUT",
    credentials: "same-origin",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ markAllRead: true })
  });
  await fetchAllInboxChats();
};

function filteredInboxChats(chats) {
  return sortedChats(chats).filter(c => {
    if (inboxFilter === "unread" && unreadCount(c) === 0) return false;
    if (inboxSearch) {
      const hay = (chatDisplayName(c) + " " + (c.buyerEmail || "") + " " +
        (c.messages || []).map(m => m.text).join(" ")).toLowerCase();
      if (!hay.includes(inboxSearch)) return false;
    }
    return true;
  });
}

function sortedChats(chats) {
  return chats.filter(c => (c.messages || []).length > 0)
    .sort((a, b) => (lastMsg(b)?.time || 0) - (lastMsg(a)?.time || 0));
}

function chatDisplayName(chat) {
  return chat.buyerName || chat.buyerEmail || chat.id;
}

function updateUnreadBadge(chats) {
  const unread = chats.reduce((s, c) => s + unreadCount(c), 0);
  const navBadge  = document.getElementById("chat-unread-badge");
  const inboxPill = document.getElementById("inbox-unread-pill");
  if (navBadge) {
    navBadge.textContent = unread;
    navBadge.style.display = unread > 0 ? "flex" : "none";
    navBadge.classList.toggle("hidden", unread === 0);
  }
  if (inboxPill) {
    inboxPill.textContent = `${unread} unread`;
    inboxPill.classList.toggle("hidden", unread === 0);
  }
}

function buyerOrderCount(chat) {
  const key = chat.id;
  return (window.allIncomingOrders || []).filter(o => chatKeyForOrder(o) === key).length;
}

function renderChatInboxSection(chats) {
  const listEl = document.getElementById("chat-inbox-list");
  if (!listEl) return;
  const withChat = sortedChats(chats);

  if (withChat.length === 0) {
    listEl.innerHTML = `<div style="padding:2rem; text-align:center; color:#555; font-size:0.85rem;">No buyer messages yet. When a buyer sends a message, it will appear here.</div>`;
    return;
  }

  listEl.innerHTML = withChat.map(chat => {
    const msgs = chat.messages || [];
    const last = lastMsg(chat);
    const unreadN = unreadCount(chat);
    const isUnread = unreadN > 0;
    const time = last?.time ? new Date(last.time).toLocaleTimeString('en-US', {hour:'2-digit', minute:'2-digit'}) : "";
    const preview = chatEsc(last?.text && last.text.length > 50 ? last.text.slice(0, 50) + "…" : last?.text || "");
    const senderLabel = last?.sender === "buyer" ? "Buyer" : "You";
    const orders = buyerOrderCount(chat);

    return `
      <div onclick="openInboxDetail('${chatEsc(chat.id)}')" style="display:flex; align-items:center; gap:12px; padding:0.9rem 1rem; border-bottom:1px solid rgba(255,255,255,0.05); cursor:pointer; transition:background 0.2s; ${isUnread ? 'background:rgba(0,242,254,0.06);' : ''}" onmouseover="this.style.background='rgba(255,255,255,0.03)'" onmouseout="this.style.background='${isUnread ? 'rgba(0,242,254,0.06)' : 'transparent'}'">
        <div style="width:40px; height:40px; border-radius:50%; background:${isUnread ? 'rgba(0,242,254,0.2)' : 'rgba(255,255,255,0.05)'}; display:flex; align-items:center; justify-content:center; font-size:1.1rem; flex-shrink:0; border:1px solid ${isUnread ? 'rgba(0,242,254,0.35)' : 'rgba(255,255,255,0.08)'}">🧑‍💻</div>
        <div style="flex:1; min-width:0;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:3px;">
            <span style="font-size:0.8rem; font-weight:${isUnread ? '800' : '600'}; color:${isUnread ? 'white' : 'rgba(255,255,255,0.7)'};">${chatEsc(chatDisplayName(chat))}</span>
            <span style="font-size:0.65rem; color:#555;">${time}</span>
          </div>
          <div style="font-size:0.72rem; color:#888; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
            <span style="color:${isUnread ? '#00f2fe' : '#666'};">${senderLabel}:</span> ${preview}
          </div>
          <div style="margin-top:3px; font-size:0.65rem; color:#555;">${orders} order · ${msgs.length} message${msgs.length !== 1 ? 's' : ''}</div>
        </div>
        ${isUnread ? `<div style="min-width:20px; height:20px; padding:0 5px; border-radius:99px; background:#00f2fe; color:#030717; font-size:11px; font-weight:800; display:flex; align-items:center; justify-content:center; flex-shrink:0;">${unreadN}</div>` : ''}
      </div>`;
  }).join("");
}

window.refreshChatInbox = function() {
  renderChatInboxSection(inboxChatsCache);
  updateUnreadBadge(inboxChatsCache);
};

window.openChatInbox = function() {
  const panel = document.getElementById("chatInboxPanel");
  const inner = document.getElementById("chatInboxPanelInner");
  if (!panel || !inner) return;
  panel.classList.remove("hidden");
  setTimeout(() => { inner.style.transform = "translateX(0)"; }, 10);
  renderInboxConvoList(inboxChatsCache);
  if (window.logActivity) window.logActivity("view_inbox", { threadCount: inboxChatsCache.length });
};

window.closeChatInbox = function() {
  const inner = document.getElementById("chatInboxPanelInner");
  if (inner) inner.style.transform = "translateX(100%)";
  setTimeout(() => {
    const panel = document.getElementById("chatInboxPanel");
    if (panel) panel.classList.add("hidden");
    closeInboxDetailSilent();
  }, 350);
};

window.closeChatInboxOnBg = function(e) {
  if (e.target === document.getElementById("chatInboxPanel")) window.closeChatInbox();
};

function renderInboxConvoList(chats) {
  const listEl = document.getElementById("inboxConvoList");
  if (!listEl) return;
  const withChat = filteredInboxChats(chats);

  if (withChat.length === 0) {
    listEl.innerHTML = `<div style="text-align:center; padding:3rem 1rem; color:#555; font-size:0.82rem; line-height:1.6;">
      <div style="font-size:2rem; margin-bottom:0.5rem;">💬</div>
      ${inboxSearch || inboxFilter === "unread" ? "No conversations match." : "No buyer messages yet.<br>Messages will appear here when a buyer contacts you."}
    </div>`;
    return;
  }

  listEl.innerHTML = withChat.map(chat => {
    const last = lastMsg(chat);
    const unreadN = unreadCount(chat);
    const isUnread = unreadN > 0;
    const time = last?.time ? new Date(last.time).toLocaleTimeString('en-US', {hour:'2-digit', minute:'2-digit'}) : "";
    const preview = chatEsc(last?.text && last.text.length > 45 ? last.text.slice(0, 45) + "…" : last?.text || "");
    const senderLabel = last?.sender === "buyer" ? "Buyer" : "You";

    return `
      <div onclick="openInboxDetail('${chatEsc(chat.id)}')" style="display:flex; align-items:center; gap:12px; padding:0.85rem; border-radius:12px; cursor:pointer; transition:background 0.15s; margin-bottom:4px; ${isUnread ? 'background:rgba(0,242,254,0.08); border:1px solid rgba(0,242,254,0.25);' : 'background:rgba(255,255,255,0.03); border:1px solid rgba(255,255,255,0.05);'}" onmouseover="this.style.background='rgba(255,255,255,0.06)'" onmouseout="this.style.background='${isUnread ? 'rgba(0,242,254,0.08)' : 'rgba(255,255,255,0.03)'}'">
        <div style="width:42px; height:42px; border-radius:50%; background:${isUnread ? 'rgba(0,242,254,0.25)' : 'rgba(255,255,255,0.08)'}; display:flex; align-items:center; justify-content:center; font-size:1.2rem; flex-shrink:0;">🧑‍💻</div>
        <div style="flex:1; min-width:0;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:2px;">
            <span style="font-size:0.8rem; font-weight:${isUnread ? '800' : '600'}; color:${isUnread ? 'white' : 'rgba(255,255,255,0.65)'};">${chatEsc(chatDisplayName(chat))}</span>
            <span style="font-size:0.62rem; color:#555;">${time}</span>
          </div>
          <div style="font-size:0.7rem; color:#777; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
            <span style="color:${isUnread ? '#00f2fe' : '#555'};">${senderLabel}:</span> ${preview || 'No messages'}
          </div>
        </div>
        ${isUnread ? `<div style="min-width:20px; height:20px; padding:0 5px; border-radius:99px; background:#00f2fe; color:#030717; font-size:11px; font-weight:800; display:flex; align-items:center; justify-content:center; flex-shrink:0;">${unreadN}</div>` : ''}
      </div>`;
  }).join("");
}

window.openInboxDetail = function(chatKey) {
  const panel = document.getElementById("chatInboxPanel");
  if (panel && panel.classList.contains("hidden")) window.openChatInbox();
  currentInboxChatKey = chatKey;
  markChatRead(chatKey);
  const detailEl = document.getElementById("inboxChatDetail");
  const titleEl  = document.getElementById("inboxDetailTitle");
  const subEl    = document.getElementById("inboxDetailSub");
  if (!detailEl) return;

  const chat = inboxChatsCache.find(c => c.id === chatKey) || { id: chatKey };
  titleEl.textContent = chatDisplayName(chat);
  subEl.textContent = (chat.buyerEmail || "") + (buyerOrderCount(chat) ? ` · ${buyerOrderCount(chat)} order` : "");

  detailEl.style.display = "flex";
  detailEl.classList.remove("hidden");

  if (inboxChatPollTimer) clearInterval(inboxChatPollTimer);
  const pollInboxThread = async () => {
    try {
      const res = await fetch(`/api/chats?key=${encodeURIComponent(chatKey)}`, { credentials: "same-origin" });
      if (!res.ok) return;
      const payload = await window.safeJson(res);
      const d = payload?.chat || {};
      const msgs = d.messages || [];
      renderInboxMessages(msgs);
      const l = msgs.at(-1);
      if (l && l.sender === "buyer" && (l.time || 0) > (d.sellerReadAt || 0) && currentInboxChatKey === chatKey) markChatRead(chatKey);
    } catch (_) {}
  };
  pollInboxThread();
  inboxChatPollTimer = setInterval(pollInboxThread, 3000);

  document.getElementById("inboxChatInput")?.focus();
};

function renderInboxMessages(msgs) {
  const box = document.getElementById("inboxChatBody");
  if (!box) return;

  if (msgs.length === 0) {
    box.innerHTML = `<div style="text-align:center; color:#555; font-size:0.8rem; padding:2rem;">No messages yet. Start the conversation!</div>`;
    return;
  }

  box.innerHTML = msgs.map(m => {
    const isSeller = m.sender === "seller";
    const time = m.time ? new Date(m.time).toLocaleTimeString('en-US', {hour:'2-digit', minute:'2-digit'}) : "";
    return `
      <div style="display:flex; flex-direction:column; align-items:${isSeller ? 'flex-end' : 'flex-start'};">
        <span style="font-size:0.6rem; color:#555; margin-bottom:3px; padding-right:4px; padding-left:4px;">${isSeller ? 'YOU' : 'BUYER'} · ${time}</span>
        <div style="max-width:80%; padding:0.6rem 0.9rem; border-radius:${isSeller ? '14px 14px 2px 14px' : '14px 14px 14px 2px'}; font-size:0.82rem; line-height:1.4; ${isSeller ? 'background:linear-gradient(135deg,#0284c7,#00f2fe); color:#030717; font-weight:700;' : 'background:rgba(255,255,255,0.08); color:white;'}">
          ${chatEsc(m.text)}
        </div>
      </div>`;
  }).join("");
  box.scrollTop = box.scrollHeight;
}

window.sendInboxReply = async function() {
  const input = document.getElementById("inboxChatInput");
  if (!input) return;
  const val = input.value.trim();
  if (!val || !currentInboxChatKey) return;
  input.value = "";
  await sendSellerChatTo(currentInboxChatKey, null, val);
  const res = await fetch(`/api/chats?key=${encodeURIComponent(currentInboxChatKey)}`, { credentials: "same-origin" });
  if (res.ok) {
    const payload = await window.safeJson(res);
    renderInboxMessages(payload?.chat?.messages || []);
  }
};

window.closeInboxDetail = function() {
  closeInboxDetailSilent();
  renderInboxConvoList(inboxChatsCache);
};

function closeInboxDetailSilent() {
  const detailEl = document.getElementById("inboxChatDetail");
  if (detailEl) { detailEl.style.display = "none"; detailEl.classList.add("hidden"); }
  if (inboxChatPollTimer) { clearInterval(inboxChatPollTimer); inboxChatPollTimer = null; }
  currentInboxChatKey = null;
}

// Start inbox listener after all inbox state is declared
if (currentSeller) initChatInbox();

