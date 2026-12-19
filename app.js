/* US Store — Interactive Shopping Cart & WhatsApp Checkout Engine */
(function () {
  "use strict";

  var storeConfig = {
    store_name: "US Store",
    whatsapp_number: "923261421100",
    display_phone: "0326-1421100",
    currency: "Rs.",
    delivery_fee: 250,
    free_delivery_over: 3000
  };

  var allProducts = [];
  var activeCategory = "All";
  var searchQuery = "";
  var sortMode = "featured";
  var cart = [];

  try {
    var savedCart = localStorage.getItem("us_store_cart_v1");
    if (savedCart) cart = JSON.parse(savedCart) || [];
  } catch (e) {
    cart = [];
  }

  // Theme Toggle
  try {
    if (localStorage.getItem("us_store_theme") === "light") {
      document.body.classList.add("light-theme");
    }
  } catch (e) {}

  var themeBtn = document.getElementById("themeBtn");
  function syncThemeLabel() {
    if (!themeBtn) return;
    themeBtn.textContent = document.body.classList.contains("light-theme") ? "Dark" : "Light";
  }
  syncThemeLabel();
  if (themeBtn) {
    themeBtn.addEventListener("click", function () {
      document.body.classList.toggle("light-theme");
      var isLight = document.body.classList.contains("light-theme");
      try { localStorage.setItem("us_store_theme", isLight ? "light" : "dark"); } catch (e) {}
      syncThemeLabel();
    });
  }

  // Utilities
  function esc(s) {
    return String(s || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function money(n) {
    return storeConfig.currency + " " + Number(n || 0).toLocaleString("en-PK");
  }

  var toastEl = document.getElementById("toast");
  var toastTimer = null;
  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toastEl.classList.remove("show");
    }, 2200);
  }

  function saveCart() {
    try { localStorage.setItem("us_store_cart_v1", JSON.stringify(cart)); } catch (e) {}
    updateCartBadge();
  }

  function updateCartBadge() {
    var count = 0;
    for (var i = 0; i < cart.length; i++) count += cart[i].qty;
    var badge = document.getElementById("cartCount");
    if (badge) badge.textContent = String(count);
  }

  function findProduct(id) {
    for (var i = 0; i < allProducts.length; i++) {
      if (allProducts[i].id === id) return allProducts[i];
    }
    return null;
  }

  function addToCart(productId, variant) {
    var p = findProduct(productId);
    if (!p) return;
    var chosenVar = variant || (p.variants && p.variants[0]) || "Standard";
    for (var i = 0; i < cart.length; i++) {
      if (cart[i].id === p.id && cart[i].variant === chosenVar) {
        cart[i].qty += 1;
        saveCart();
        showToast("Added another " + p.name);
        return;
      }
    }
    cart.push({
      id: p.id,
      name: p.name,
      price: p.price,
      image: p.image,
      variant: chosenVar,
      qty: 1
    });
    saveCart();
    showToast("Added to cart: " + p.name);
  }

  function calcTotals() {
    var subtotal = 0;
    for (var i = 0; i < cart.length; i++) {
      subtotal += cart[i].price * cart[i].qty;
    }
    var delivery = 0;
    if (subtotal > 0) {
      delivery = subtotal >= storeConfig.free_delivery_over ? 0 : storeConfig.delivery_fee;
    }
    return { subtotal: subtotal, delivery: delivery, total: subtotal + delivery };
  }

  // Render Categories
  function renderCategories() {
    var bar = document.getElementById("catBar");
    if (!bar) return;
    var cats = ["All"];
    for (var i = 0; i < allProducts.length; i++) {
      if (cats.indexOf(allProducts[i].category) === -1) {
        cats.push(allProducts[i].category);
      }
    }
    bar.innerHTML = "";
    for (var j = 0; j < cats.length; j++) {
      (function (cat) {
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "chip" + (cat === activeCategory ? " active" : "");
        btn.textContent = cat;
        btn.addEventListener("click", function () {
          activeCategory = cat;
          renderCategories();
          renderProducts();
        });
        bar.appendChild(btn);
      })(cats[j]);
    }
  }

  // Render Product Cards
  function renderProducts() {
    var grid = document.getElementById("productGrid");
    if (!grid) return;
    var q = searchQuery.toLowerCase().trim();

    var filtered = allProducts.filter(function (p) {
      var catOk = activeCategory === "All" || p.category === activeCategory;
      var qOk = !q
        || p.name.toLowerCase().indexOf(q) !== -1
        || p.category.toLowerCase().indexOf(q) !== -1
        || p.description.toLowerCase().indexOf(q) !== -1;
      return catOk && qOk;
    });

    if (sortMode === "low") {
      filtered.sort(function (a, b) { return a.price - b.price; });
    } else if (sortMode === "high") {
      filtered.sort(function (a, b) { return b.price - a.price; });
    }

    if (!filtered.length) {
      grid.innerHTML = '<div class="empty-state" style="grid-column:1/-1;">No products matched your search. Try another keyword or tap All.</div>';
      return;
    }

    var html = "";
    for (var i = 0; i < filtered.length; i++) {
      var p = filtered[i];
      var pct = p.old_price > p.price ? Math.round(((p.old_price - p.price) / p.old_price) * 100) : 0;
      html += '<article class="p-card">'
        + '<div class="p-media" data-qv="' + esc(p.id) + '">'
        + '<img src="' + esc(p.image) + '" alt="' + esc(p.name) + '" loading="lazy">'
        + (p.badge ? '<span class="p-badge">' + esc(p.badge) + '</span>' : '')
        + (pct > 0 ? '<span class="p-save">-' + pct + '%</span>' : '')
        + '</div>'
        + '<div class="p-body">'
        + '<div class="p-meta"><span>' + esc(p.category) + '</span><span class="p-rating">&#9733; ' + esc(p.rating) + '</span></div>'
        + '<h3 class="p-title" data-qv="' + esc(p.id) + '">' + esc(p.name) + '</h3>'
        + '<div class="p-price-row">'
        + '<span class="p-price">' + esc(money(p.price)) + '</span>'
        + (p.old_price > p.price ? '<span class="p-old">' + esc(money(p.old_price)) + '</span>' : '')
        + '</div>'
        + '<div class="p-actions">'
        + '<button class="btn btn-primary btn-sm" type="button" data-add="' + esc(p.id) + '">Add to Cart</button>'
        + '<button class="btn btn-outline btn-sm" type="button" data-qv="' + esc(p.id) + '">View</button>'
        + '</div>'
        + '</div>'
        + '</article>';
    }
    grid.innerHTML = html;
  }

  // Product Grid Event Delegation
  var productGrid = document.getElementById("productGrid");
  if (productGrid) {
    productGrid.addEventListener("click", function (e) {
      var addBtn = e.target.closest("[data-add]");
      if (addBtn) {
        addToCart(addBtn.getAttribute("data-add"));
        return;
      }
      var qvEl = e.target.closest("[data-qv]");
      if (qvEl) {
        openQuickView(qvEl.getAttribute("data-qv"));
      }
    });
  }

  // Quick View Modal
  var qvModal = document.getElementById("qvModal");
  var qvBody = document.getElementById("qvBody");
  var qvTitle = document.getElementById("qvTitle");

  function openQuickView(id) {
    var p = findProduct(id);
    if (!p || !qvModal || !qvBody) return;
    qvTitle.textContent = p.name;
    var varOptions = "";
    var vars = (p.variants && p.variants.length) ? p.variants : ["Standard"];
    for (var i = 0; i < vars.length; i++) {
      varOptions += '<option value="' + esc(vars[i]) + '">' + esc(vars[i]) + '</option>';
    }
    qvBody.innerHTML = '<img class="qv-img" src="' + esc(p.image) + '" alt="' + esc(p.name) + '">'
      + '<div class="p-price-row" style="margin-bottom:10px;">'
      + '<span class="p-price" style="font-size:1.35rem;">' + esc(money(p.price)) + '</span>'
      + (p.old_price > p.price ? '<span class="p-old">' + esc(money(p.old_price)) + '</span>' : '')
      + '</div>'
      + '<p style="color:var(--muted);margin-bottom:14px;font-size:0.94rem;">' + esc(p.description) + '</p>'
      + '<div class="field"><label for="qvVariant">Select Option / Size</label><select id="qvVariant">' + varOptions + '</select></div>'
      + '<div class="hero-btns" style="margin-top:14px;">'
      + '<button id="qvAddBtn" class="btn btn-primary" type="button" style="flex:1;">Add to Cart</button>'
      + '<button id="qvDirectWa" class="btn btn-blue" type="button" style="flex:1;">Buy Now on WhatsApp</button>'
      + '</div>';

    document.getElementById("qvAddBtn").addEventListener("click", function () {
      var v = document.getElementById("qvVariant").value;
      addToCart(p.id, v);
      qvModal.classList.remove("open");
    });

    document.getElementById("qvDirectWa").addEventListener("click", function () {
      var v = document.getElementById("qvVariant").value;
      var msg = "Assalam-o-Alaikum " + storeConfig.store_name + "!%0A"
        + "I want to order:%0A"
        + "- " + p.name + " (" + v + ")%0A"
        + "- Price: " + money(p.price) + "%0A"
        + "Please confirm availability.";
      window.open("https://wa.me/" + storeConfig.whatsapp_number + "?text=" + msg, "_blank");
    });

    qvModal.classList.add("open");
  }

  // Cart Drawer
  var cartDrawer = document.getElementById("cartDrawer");
  var cartItemsEl = document.getElementById("cartItems");
  var cartSummaryEl = document.getElementById("cartSummary");

  function renderCart() {
    if (!cartItemsEl || !cartSummaryEl) return;
    if (!cart.length) {
      cartItemsEl.innerHTML = '<div class="empty-state">Your shopping cart is empty.<br>Tap <strong>Add to Cart</strong> on any product to begin.</div>';
      cartSummaryEl.innerHTML = '<button class="btn btn-outline" type="button" style="width:100%;" id="continueShopBtn">Continue Shopping</button>';
      var cb = document.getElementById("continueShopBtn");
      if (cb) cb.addEventListener("click", function () { cartDrawer.classList.remove("open"); });
      return;
    }

    var html = "";
    for (var i = 0; i < cart.length; i++) {
      var it = cart[i];
      html += '<div class="cart-item">'
        + '<img src="' + esc(it.image) + '" alt="' + esc(it.name) + '">'
        + '<div class="cart-info">'
        + '<h4>' + esc(it.name) + '</h4>'
        + '<div class="cart-var">' + esc(it.variant) + ' • ' + esc(money(it.price)) + '</div>'
        + '<div class="qty-row">'
        + '<button class="qty-btn" type="button" data-dec="' + i + '">-</button>'
        + '<strong>' + it.qty + '</strong>'
        + '<button class="qty-btn" type="button" data-inc="' + i + '">+</button>'
        + '<button class="qty-btn" type="button" data-del="' + i + '" style="margin-left:auto;color:#ef4444;">&times;</button>'
        + '</div>'
        + '</div>'
        + '</div>';
    }
    cartItemsEl.innerHTML = html;

    var t = calcTotals();
    var freeNote = t.delivery === 0
      ? '<span style="color:#10b981;font-weight:700;">FREE</span>'
      : esc(money(t.delivery));

    cartSummaryEl.innerHTML =
      '<div class="summary-row"><span>Subtotal</span><span>' + esc(money(t.subtotal)) + '</span></div>'
      + '<div class="summary-row"><span>Delivery Charges</span><span>' + freeNote + '</span></div>'
      + '<div class="summary-row total"><span>Grand Total</span><span>' + esc(money(t.total)) + '</span></div>'
      + '<button id="goCheckoutBtn" class="btn btn-primary" type="button" style="width:100%;">Proceed to WhatsApp Checkout</button>';

    document.getElementById("goCheckoutBtn").addEventListener("click", function () {
      cartDrawer.classList.remove("open");
      openCheckoutModal();
    });
  }

  if (cartItemsEl) {
    cartItemsEl.addEventListener("click", function (e) {
      var inc = e.target.getAttribute("data-inc");
      var dec = e.target.getAttribute("data-dec");
      var del = e.target.getAttribute("data-del");
      if (inc !== null) {
        cart[Number(inc)].qty += 1;
        saveCart();
        renderCart();
      } else if (dec !== null) {
        var idx = Number(dec);
        cart[idx].qty -= 1;
        if (cart[idx].qty <= 0) cart.splice(idx, 1);
        saveCart();
        renderCart();
      } else if (del !== null) {
        cart.splice(Number(del), 1);
        saveCart();
        renderCart();
      }
    });
  }

  // Checkout Modal & WhatsApp Order Bill Generator
  var checkoutModal = document.getElementById("checkoutModal");
  var checkoutSummary = document.getElementById("checkoutSummary");
  var checkoutForm = document.getElementById("checkoutForm");

  function openCheckoutModal() {
    if (!cart.length) {
      showToast("Your cart is empty");
      return;
    }
    var t = calcTotals();
    checkoutSummary.innerHTML =
      '<div class="summary-row"><span>Items in Cart</span><span>' + cart.length + ' product(s)</span></div>'
      + '<div class="summary-row"><span>Delivery</span><span>' + (t.delivery === 0 ? "FREE" : esc(money(t.delivery))) + '</span></div>'
      + '<div class="summary-row total"><span>Total Payable</span><span>' + esc(money(t.total)) + '</span></div>';
    checkoutModal.classList.add("open");
  }

  if (checkoutForm) {
    checkoutForm.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!cart.length) return;
      var name = document.getElementById("cName").value.trim();
      var phone = document.getElementById("cPhone").value.trim();
      var city = document.getElementById("cCity").value.trim();
      var addr = document.getElementById("cAddress").value.trim();
      var pay = document.getElementById("cPay").value;
      var note = document.getElementById("cNote").value.trim();

      if (!name || !phone || !city || !addr) {
        showToast("Please fill all required delivery fields");
        return;
      }

      var t = calcTotals();
      var orderId = "US" + String(Date.now()).slice(-6);
      var lines = [];
      lines.push("*NEW ORDER — " + storeConfig.store_name + "*");
      lines.push("Order ID: #" + orderId);
      lines.push("--------------------------");
      for (var i = 0; i < cart.length; i++) {
        var it = cart[i];
        lines.push((i + 1) + ". " + it.name + " (" + it.variant + ")");
        lines.push("   Qty: " + it.qty + " x " + money(it.price) + " = " + money(it.price * it.qty));
      }
      lines.push("--------------------------");
      lines.push("Subtotal: " + money(t.subtotal));
      lines.push("Delivery: " + (t.delivery === 0 ? "FREE" : money(t.delivery)));
      lines.push("*Grand Total: " + money(t.total) + "*");
      lines.push("Payment: " + pay);
      lines.push("--------------------------");
      lines.push("*Customer Details:*");
      lines.push("Name: " + name);
      lines.push("Phone: " + phone);
      lines.push("City: " + city);
      lines.push("Address: " + addr);
      if (note) lines.push("Note: " + note);

      var waUrl = "https://wa.me/" + storeConfig.whatsapp_number + "?text=" + encodeURIComponent(lines.join("\n"));
      window.open(waUrl, "_blank");
      checkoutModal.classList.remove("open");
      cart = [];
      saveCart();
      showToast("Order #" + orderId + " opened in WhatsApp!");
    });
  }

  // Policy Modal (Shipping / Return / Privacy)
  var infoModal = document.getElementById("infoModal");
  var infoTitle = document.getElementById("infoTitle");
  var infoBody = document.getElementById("infoBody");
  var policyContent = {
    about: {
      title: "About US Store",
      text: "US Store is a trusted Pakistani online shopping store offering curated Watches, Mobile Accessories, Fashion, Footwear, and Fragrances with Cash on Delivery nationwide."
    },
    shipping: {
      title: "Delivery & Return Policy",
      text: "Standard nationwide delivery takes 2 to 4 working days (Rs. 250 flat fee, FREE on orders above Rs. 3,000). Easy 7-day replacement guarantee in case of any damaged or wrong item."
    },
    privacy: {
      title: "Privacy Policy",
      text: "US Store respects your privacy. Your shopping cart stays in your browser locally, and delivery details entered at checkout are sent directly to our official WhatsApp (0326-1421100) solely to fulfill your order."
    }
  };

  var policyBtns = document.querySelectorAll("[data-policy]");
  for (var pb = 0; pb < policyBtns.length; pb++) {
    policyBtns[pb].addEventListener("click", function () {
      var key = this.getAttribute("data-policy");
      var d = policyContent[key];
      if (!d || !infoModal) return;
      infoTitle.textContent = d.title;
      infoBody.innerHTML = '<p style="color:var(--muted);line-height:1.7;">' + esc(d.text) + '</p>';
      infoModal.classList.add("open");
    });
  }

  // Open / Close Handlers
  var openCartBtn = document.getElementById("openCartBtn");
  if (openCartBtn) {
    openCartBtn.addEventListener("click", function () {
      renderCart();
      cartDrawer.classList.add("open");
    });
  }

  var closeBtns = document.querySelectorAll("[data-close]");
  for (var cb = 0; cb < closeBtns.length; cb++) {
    closeBtns[cb].addEventListener("click", function () {
      var target = document.getElementById(this.getAttribute("data-close"));
      if (target) target.classList.remove("open");
    });
  }

  var overlays = document.querySelectorAll(".overlay");
  for (var ov = 0; ov < overlays.length; ov++) {
    overlays[ov].addEventListener("click", function (e) {
      if (e.target === this) this.classList.remove("open");
    });
  }

  // Search & Sort Inputs
  function bindSearch(el) {
    if (!el) return;
    el.addEventListener("input", function () {
      searchQuery = el.value;
      var other = el.id === "searchDesktop"
        ? document.getElementById("searchMobile")
        : document.getElementById("searchDesktop");
      if (other && other.value !== searchQuery) other.value = searchQuery;
      renderProducts();
    });
  }
  bindSearch(document.getElementById("searchDesktop"));
  bindSearch(document.getElementById("searchMobile"));

  var sortEl = document.getElementById("sortSelect");
  if (sortEl) {
    sortEl.addEventListener("change", function () {
      sortMode = sortEl.value;
      renderProducts();
    });
  }

  // Load Store Data from products.json
  updateCartBadge();
  fetch("./products.json")
    .then(function (r) { return r.json(); })
    .then(function (data) {
      if (data.store_name) storeConfig.store_name = data.store_name;
      if (data.whatsapp_number) storeConfig.whatsapp_number = data.whatsapp_number;
      if (data.display_phone) storeConfig.display_phone = data.display_phone;
      if (data.currency) storeConfig.currency = data.currency;
      if (typeof data.delivery_fee === "number") storeConfig.delivery_fee = data.delivery_fee;
      if (typeof data.free_delivery_over === "number") storeConfig.free_delivery_over = data.free_delivery_over;
      var rib = document.getElementById("topRibbon");
      if (rib && data.announcement) rib.textContent = data.announcement;
      allProducts = Array.isArray(data.products) ? data.products : [];
      renderCategories();
      renderProducts();
    })
    .catch(function () {
      if (productGrid) {
        productGrid.innerHTML = '<div class="empty-state" style="grid-column:1/-1;">Unable to load products.json. Make sure products.json is uploaded next to index.html.</div>';
      }
    });
})();
