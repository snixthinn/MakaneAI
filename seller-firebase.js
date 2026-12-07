// seller-firebase.js — Cookie-authenticated Seller API helpers

window.saveMenuToFirestore = async function(item) {
  const res = await fetch("/api/products", {
    method: "POST",
    credentials: "same-origin",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(item)
  });
  return await window.safeJson(res);
};

window.updateStockFirestore = async function(id, stock) {
  const res = await fetch(`/api/products?id=${encodeURIComponent(id)}`, {
    method: "PUT",
    credentials: "same-origin",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ id, stock })
  });
  return await window.safeJson(res);
};
