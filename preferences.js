// preferences.js — Shared Theme (Dark/Light) & Language (EN/ID) manager for Makan.ai
(function () {
    const THEME_KEY = "makan_theme";
    const LANG_KEY  = "makan_lang";

    const I18N = {
        en: {
            // Shared
            sign_out: "Sign Out",
            tagline: "Premium Digital Concierge",
            send: "Send",
            close: "Close",
            cancel: "Cancel",

            // Login
            tab_login: "Sign In",
            tab_register: "Create Account",
            email_label: "Email Address",
            password_label: "Password",
            full_name_label: "Full Name",
            confirm_pw_label: "Confirm Password",
            btn_login: "Sign In",
            btn_register: "Create Account",
            no_account: "Don't have an account?",
            have_account: "Already have an account?",
            create_here: "Create one →",
            signin_here: "Sign in here →",

            // Buyer Nav & Menu
            nav_track: "Track Order",
            nav_history: "History",
            nav_chat: "Chat",
            nav_cart: "Cart",
            dock_menu: "MENU",
            cat_food: "Food",
            cat_drinks: "Drinks",
            cat_dessert: "Dessert",
            welcome_msg: 'Hello! Welcome to <b>Makan.ai</b>. Choose one of our 3 menu categories — <b>Food</b>, <b>Drinks</b>, or <b>Dessert</b> — and filter by <b>Cheap</b>, <b>Spicy</b>, or <b>Sweet</b>!',
            chat_placeholder: "Type your cravings (e.g. '2 bakso' or 'ayam bakar')...",
            cart_title: "Your Cart",
            cart_subtitle: "Review your items before checkout",
            cart_total: "Total",
            cart_checkout: "Checkout Now",
            cart_continue: "Continue Browsing",
            buyer_chat_sub: "Live Chat",
            buyer_chat_placeholder: "Message the restaurant...",

            // Buyer JS dynamic
            js_all: "All",
            js_cheap: "💸 Cheap",
            js_spicy: "🔥 Spicy",
            js_sweet: "🍯 Sweet",
            js_add: "Add",
            js_sold_out: "Sold Out",
            js_stock: "Stock",
            js_in_cart: "in cart",
            js_price: "Price",
            js_choose_fav: "Choose your favorite — tap <b>+ Add</b> to put items in your cart:",
            js_no_match: "No items match this filter yet.",
            js_food_menu: "Food Menu",
            js_drinks_menu: "Drinks Menu",
            js_dessert_menu: "Dessert Menu",
            js_all_menu: "All Menu Catalog",
            js_empty_cart_title: "Your cart is empty",
            js_empty_cart_desc: "Browse our delicious menu and add items to get started!",
            js_explore_menu: "🍽️ Explore Menu",
            js_chat_merchant: "💬 Chat with Merchant",
            js_order_details: "Order Details",
            js_no_chat_msgs: "No messages yet. Start a conversation with the restaurant!",

            // Seller
            seller_center: "Seller Center",
            seller_inbox: "Inbox",
            seller_dash_title: "Seller Dashboard",
            seller_dash_sub: "Manage your inventory and monitor sales",
            seller_status: "Status",
            seller_open: "OPEN",
            stat_total: "Total Items",
            stat_low: "Low Stock Alert",
            stat_out: "Out of Stock",
            inv_title: "Inventory List",
            inv_sub: "Add, edit and track your menu stock",
            inv_add: "Add New Menu",
            orders_title: "Incoming Orders",
            orders_live: "Live Sync",
            orders_sub: "Orders grouped by customer with direct actions and real-time tracking",
            orders_total: "Total Orders",
            orders_pending: "Pending",
            orders_preparing: "Preparing",
            orders_ontheway: "On the Way",
            orders_completed: "Completed",
            orders_rejected: "Rejected",
            orders_all: "All",
            orders_search_ph: "Search customer, order #ID, food item, or address...",
            accounts_title: "Seller Accounts",
            accounts_sub: "Manage who has access to this Seller Dashboard",
            accounts_add: "Add Seller Account",
            inbox_title: "Chat Inbox",
            inbox_sub: "Private messages from buyers",
            inbox_refresh: "Refresh",
            inbox_search_ph: "Search buyer or message...",
            inbox_unread: "Unread",
            inbox_mark_read: "✓ Mark all read",
            receipt_title: "🧾 Payment Receipt",
            receipt_sub: "Receipt preview before printing",
            receipt_print: "Print / Save as PDF"
        },
        id: {
            // Shared
            sign_out: "Keluar",
            tagline: "Asisten Kuliner Digital",
            send: "Kirim",
            close: "Tutup",
            cancel: "Batal",

            // Login
            tab_login: "Masuk",
            tab_register: "Buat Akun",
            email_label: "Alamat Email",
            password_label: "Kata Sandi",
            full_name_label: "Nama Lengkap",
            confirm_pw_label: "Konfirmasi Kata Sandi",
            btn_login: "Masuk",
            btn_register: "Buat Akun",
            no_account: "Belum punya akun?",
            have_account: "Sudah punya akun?",
            create_here: "Daftar di sini →",
            signin_here: "Masuk di sini →",

            // Buyer Nav & Menu
            nav_track: "Lacak Pesanan",
            nav_history: "Riwayat",
            nav_chat: "Chat",
            nav_cart: "Keranjang",
            dock_menu: "MENU",
            cat_food: "Makanan",
            cat_drinks: "Minuman",
            cat_dessert: "Dessert",
            welcome_msg: 'Halo! Selamat datang di <b>Makan.ai</b>. Pilih salah satu dari 3 kategori menu — <b>Makanan</b>, <b>Minuman</b>, atau <b>Dessert</b> — lalu filter berdasarkan <b>Murah</b>, <b>Pedas</b>, atau <b>Manis</b>!',
            chat_placeholder: "Ketik pesanan Anda (mis. '2 bakso' atau 'ayam bakar')...",
            cart_title: "Keranjang Anda",
            cart_subtitle: "Periksa item sebelum checkout",
            cart_total: "Total",
            cart_checkout: "Checkout Sekarang",
            cart_continue: "Lanjut Belanja",
            buyer_chat_sub: "Chat Langsung",
            buyer_chat_placeholder: "Kirim pesan ke restoran...",

            // Buyer JS dynamic
            js_all: "Semua",
            js_cheap: "💸 Murah",
            js_spicy: "🔥 Pedas",
            js_sweet: "🍯 Manis",
            js_add: "Tambah",
            js_sold_out: "Habis",
            js_stock: "Stok",
            js_in_cart: "di keranjang",
            js_price: "Harga",
            js_choose_fav: "Pilih favorit Anda — tekan <b>+ Tambah</b> untuk memasukkan ke keranjang:",
            js_no_match: "Belum ada menu yang cocok dengan filter ini.",
            js_food_menu: "Menu Makanan",
            js_drinks_menu: "Menu Minuman",
            js_dessert_menu: "Menu Dessert",
            js_all_menu: "Semua Daftar Menu",
            js_empty_cart_title: "Keranjang Anda kosong",
            js_empty_cart_desc: "Jelajahi menu lezat kami dan tambahkan item untuk memulai!",
            js_explore_menu: "🍽️ Lihat Menu",
            js_chat_merchant: "💬 Chat dengan Penjual",
            js_order_details: "Detail Pesanan",
            js_no_chat_msgs: "Belum ada pesan. Mulai percakapan dengan restoran!",

            // Seller
            seller_center: "Pusat Penjual",
            seller_inbox: "Kotak Masuk",
            seller_dash_title: "Dashboard Penjual",
            seller_dash_sub: "Kelola stok menu dan pantau penjualan",
            seller_status: "Status",
            seller_open: "BUKA",
            stat_total: "Total Menu",
            stat_low: "Stok Menipis",
            stat_out: "Stok Habis",
            inv_title: "Daftar Menu",
            inv_sub: "Tambah, ubah, dan pantau stok menu Anda",
            inv_add: "Tambah Menu Baru",
            orders_title: "Pesanan Masuk",
            orders_live: "Sinkronisasi Langsung",
            orders_sub: "Pesanan dikelompokkan per pelanggan dengan aksi langsung",
            orders_total: "Total Pesanan",
            orders_pending: "Menunggu",
            orders_preparing: "Disiapkan",
            orders_ontheway: "Diantar",
            orders_completed: "Selesai",
            orders_rejected: "Ditolak",
            orders_all: "Semua",
            orders_search_ph: "Cari pelanggan, ID pesanan, menu, atau alamat...",
            accounts_title: "Akun Penjual",
            accounts_sub: "Kelola siapa yang memiliki akses ke Dashboard Penjual",
            accounts_add: "Tambah Akun Penjual",
            inbox_title: "Kotak Masuk Chat",
            inbox_sub: "Pesan pribadi dari pembeli",
            inbox_refresh: "Segarkan",
            inbox_search_ph: "Cari pembeli atau pesan...",
            inbox_unread: "Belum Dibaca",
            inbox_mark_read: "✓ Tandai semua terbaca",
            receipt_title: "🧾 Struk Pembayaran",
            receipt_sub: "Pratinjau struk sebelum mencetak",
            receipt_print: "Print / Simpan PDF"
        }
    };

    function getTheme() {
        return localStorage.getItem(THEME_KEY) === "light" ? "light" : "dark";
    }

    function applyTheme(theme) {
        const t = theme === "light" ? "light" : "dark";
        document.documentElement.setAttribute("data-theme", t);
        localStorage.setItem(THEME_KEY, t);
        updateControlButtons();
    }

    function toggleTheme() {
        applyTheme(getTheme() === "light" ? "dark" : "light");
    }

    function getLang() {
        return localStorage.getItem(LANG_KEY) === "id" ? "id" : "en";
    }

    function t(key) {
        const lang = getLang();
        return (I18N[lang] && I18N[lang][key]) || (I18N.en && I18N.en[key]) || key;
    }

    function applyLanguage(lang) {
        const l = lang === "id" ? "id" : "en";
        localStorage.setItem(LANG_KEY, l);
        document.documentElement.setAttribute("lang", l);

        document.querySelectorAll("[data-i18n]").forEach(el => {
            const key = el.getAttribute("data-i18n");
            if (I18N[l][key] !== undefined) el.textContent = I18N[l][key];
        });
        document.querySelectorAll("[data-i18n-html]").forEach(el => {
            const key = el.getAttribute("data-i18n-html");
            if (I18N[l][key] !== undefined) el.innerHTML = I18N[l][key];
        });
        document.querySelectorAll("[data-i18n-placeholder]").forEach(el => {
            const key = el.getAttribute("data-i18n-placeholder");
            if (I18N[l][key] !== undefined) el.placeholder = I18N[l][key];
        });
        document.querySelectorAll("[data-i18n-title]").forEach(el => {
            const key = el.getAttribute("data-i18n-title");
            if (I18N[l][key] !== undefined) el.title = I18N[l][key];
        });

        updateControlButtons();
        window.dispatchEvent(new CustomEvent("makan:langchange", { detail: { lang: l } }));
    }

    function toggleLang() {
        applyLanguage(getLang() === "en" ? "id" : "en");
    }

    function updateControlButtons() {
        const isLight = getTheme() === "light";
        const lang = getLang().toUpperCase();

        document.querySelectorAll("[data-theme-toggle]").forEach(btn => {
            btn.innerHTML = isLight ? "🌙" : "☀️";
            btn.title = isLight ? "Switch to Dark Mode" : "Switch to Light Mode";
        });
        document.querySelectorAll("[data-lang-toggle]").forEach(btn => {
            btn.innerHTML = `🌐 ${lang}`;
            btn.title = lang === "EN" ? "Ganti ke Bahasa Indonesia" : "Switch to English";
        });
    }

    // Apply theme immediately to avoid flash
    document.documentElement.setAttribute("data-theme", getTheme());
    document.documentElement.setAttribute("lang", getLang());

    window.MakanPrefs = {
        getTheme,
        setTheme: applyTheme,
        toggleTheme,
        getLang,
        setLang: applyLanguage,
        toggleLang,
        t,
        I18N
    };
    window.t = t;

    // Safe JSON parser that avoids "Unexpected end of JSON input" when a static server (e.g. Live Server) lacks /api/*
    window.safeJson = async function (res) {
        const text = await res.text();
        if (!text) {
            return res.ok ? { ok: true } : { ok: false, error: `Server API unavailable (HTTP ${res.status}). Run "node dev-server.js" or "vercel dev" locally.` };
        }
        try {
            return JSON.parse(text);
        } catch (_) {
            return { ok: false, error: `Non-JSON server response (HTTP ${res.status}). Run "node dev-server.js" or "vercel dev" locally.` };
        }
    };

    // Shared cookie-authenticated API helper (never touches third-party Firestore URLs from browser)
    window.apiFetch = async function (url, options = {}) {
        const opts = Object.assign({ credentials: "same-origin" }, options);
        if (opts.body && typeof opts.body !== "string") {
            opts.body = JSON.stringify(opts.body);
            opts.headers = Object.assign({ "Content-Type": "application/json" }, opts.headers || {});
        }
        const res = await fetch(url, opts);
        const data = await window.safeJson(res);
        if (!res.ok) {
            const err = new Error(data?.error || `Request failed (${res.status})`);
            err.status = res.status;
            err.data = data;
            throw err;
        }
        return data;
    };

    const ACTION_METHODS = {
        // GET — Read / View / Track / Filter actions
        view_menu: "GET",
        filter_menu: "GET",
        view_cart: "GET",
        view_history: "GET",
        track_order: "GET",
        view_receipt: "GET",
        view_inbox: "GET",
        open_chat: "GET",
        open_tracker: "GET",
        load_inventory: "GET",
        load_orders: "GET",
        load_seller_accounts: "GET",

        // PUT — Update / Edit actions
        edit_menu: "PUT",
        update_cart_qty: "PUT",
        update_order_status: "PUT",
        update_driver_location: "PUT",

        // DELETE — Delete / Remove / Clear actions
        delete_menu: "DELETE",
        remove_from_cart: "DELETE",
        clear_cart: "DELETE"
    };

    // Sends a clean HTTP request (GET/POST/PUT/DELETE) to /api/activity?action=<name>
    // so every user/seller action is clearly distinguishable in OWASP ZAP History.
    window.logActivity = function (action, details, explicitMethod) {
        try {
            if (!window.location || window.location.protocol === "file:") return Promise.resolve();
            const method = (explicitMethod || ACTION_METHODS[action] || "POST").toUpperCase();

            let actor = null;
            try {
                const raw = localStorage.getItem("makan_user");
                if (raw) {
                    const u = JSON.parse(raw);
                    actor = { email: u.email || "", name: u.name || "", role: u.role || "" };
                }
            } catch (_) {}

            const safeDetails = Object.assign({}, details || {});
            delete safeDetails.password;
            delete safeDetails.confirmPassword;

            const params = new URLSearchParams({ action });

            if (method === "GET") {
                params.set("page", window.location.pathname);
                if (actor && actor.email) params.set("actorEmail", actor.email);
                if (actor && actor.role) params.set("actorRole", actor.role);
                Object.keys(safeDetails).forEach((k) => {
                    const v = safeDetails[k];
                    if (v !== undefined && v !== null && v !== "") {
                        params.set(k, typeof v === "object" ? JSON.stringify(v) : String(v));
                    }
                });
                return fetch("/api/activity?" + params.toString(), {
                    method: "GET",
                    keepalive: true
                }).catch(() => {});
            }

            return fetch("/api/activity?" + params.toString(), {
                method,
                headers: { "Content-Type": "application/json" },
                keepalive: true,
                body: JSON.stringify({
                    action,
                    page: window.location.pathname,
                    actor,
                    details: safeDetails,
                    timestamp: new Date().toISOString()
                })
            }).catch(() => {});
        } catch (_) {
            return Promise.resolve();
        }
    };

    document.addEventListener("DOMContentLoaded", () => {
        applyTheme(getTheme());
        applyLanguage(getLang());
    });
})();
