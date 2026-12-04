import React, { useEffect, useMemo, useState } from "https://esm.sh/react@19.1.1";
import { createRoot } from "https://esm.sh/react-dom@19.1.1/client";
import htm from "https://esm.sh/htm@3.1.1";
import { addToCart, loadCart, removeFromCart, saveCart, updateQuantity } from "./cart.js";
import { FILTERS, categoryLabel, matchesFilter, matchesQuery } from "./catalog.js";
import { calculateTotal, money } from "./money.js";

const html = htm.bind(React.createElement);

function stars(rate) {
  const filled = Math.round(rate);
  return html`<span class="stars" aria-label="${rate} out of 5">
    ${[1, 2, 3, 4, 5].map((step) => html`<svg key=${step} viewBox="0 0 20 20" class=${step <= filled ? "star on" : "star"} aria-hidden="true"><path d="m10 1.8 2.1 4.6 5 .6-3.7 3.4.9 5L10 13.2 5.7 15.4l.9-5L2.9 7l5-.6z"/></svg>`)}
  </span>`;
}

function App() {
  const [products, setProducts] = useState([]);
  const [status, setStatus] = useState("loading");
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [cart, setCart] = useState(loadCart);
  const [drawer, setDrawer] = useState(false);
  const [checkout, setCheckout] = useState(false);
  const [order, setOrder] = useState(null);
  const [addedId, setAddedId] = useState(null);
  const [theme, setTheme] = useState(() => (document.documentElement.dataset.theme === "dark" ? "dark" : "light"));

  function toggleTheme() {
    const next = theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    localStorage.setItem("mercer.theme", next);
    setTheme(next);
  }

  useEffect(() => {
    const ticket = new AbortController();
    fetch("https://fakestoreapi.com/products", { signal: ticket.signal })
      .then((response) => {
        if (!response.ok) throw new Error("Catalog failed");
        return response.json();
      })
      .then((data) => {
        setProducts(Array.isArray(data) ? data : []);
        setStatus("ready");
      })
      .catch((error) => {
        if (error.name === "AbortError") return;
        setStatus("error");
      });
    return () => ticket.abort();
  }, []);

  useEffect(() => {
    saveCart(cart);
  }, [cart]);

  useEffect(() => {
    const onKey = (event) => {
      if (event.key !== "Escape") return;
      setCheckout(false);
      setDrawer(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  const shown = useMemo(
    () => products.filter((product) => matchesFilter(product, filter) && matchesQuery(product, query)),
    [products, filter, query]
  );
  const totals = calculateTotal(cart);
  const count = cart.reduce((sum, item) => sum + item.quantity, 0);

  function changeCart(next) {
    setCart(next);
  }

  function onAdd(product) {
    changeCart(addToCart(cart, product));
    setAddedId(product.id);
    window.setTimeout(() => setAddedId((current) => (current === product.id ? null : current)), 900);
  }

  function placeOrder() {
    const number = `MC-${Date.now().toString().slice(-6)}`;
    setOrder({ number, total: totals.total });
    changeCart([]);
    setDrawer(false);
  }

  return html`<div class="shop ${drawer || checkout ? "is-locked" : ""}">
    <header class="bar">
      <div class="bar-inner">
        <a class="logo" href="#catalog">Mercer</a>
        <label class="search">
          <span class="visually-hidden">Search products</span>
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4 4"/></svg>
          <input value=${query} placeholder="Search the catalog" onInput=${(event) => setQuery(event.target.value)} />
        </label>
        <div class="tools">
          <button class="theme-toggle" type="button" aria-pressed=${theme === "dark"} aria-label=${theme === "dark" ? "Switch to light theme" : "Switch to dark theme"} onClick=${toggleTheme}>
            <svg class="sun" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5 5l1.6 1.6M17.4 17.4 19 19M19 5l-1.6 1.6M6.6 17.4 5 19"/></svg>
            <svg class="moon" viewBox="0 0 24 24" aria-hidden="true"><path d="M16 3.2A8.5 8.5 0 1 0 20.8 15 7 7 0 0 1 16 3.2z"/></svg>
          </button>
          <button class="cart-button" type="button" onClick=${() => setDrawer(true)}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 7h15l-1.6 8.2a2 2 0 0 1-2 1.6H9.2a2 2 0 0 1-2-1.5L5.2 4.8H3"/><circle cx="9" cy="20" r="1.2"/><circle cx="17" cy="20" r="1.2"/></svg>
            Cart
            <span class="badge">${count}</span>
          </button>
        </div>
      </div>
    </header>

    <main id="catalog">
      <section class="intro">
        <p class="eyebrow">Catalog</p>
        <h1>Everyday goods, priced in the open.</h1>
        <p class="lede">Electronics, jewelry, and clothing from a practice catalog. The cart keeps your quantities, then adds 8% tax and $8 shipping. Shipping is free from $100.</p>
      </section>

      <div class="filters" role="tablist" aria-label="Categories">
        ${FILTERS.map((item) => html`<button
          key=${item.id}
          type="button"
          role="tab"
          aria-selected=${filter === item.id}
          class=${filter === item.id ? "chip on" : "chip"}
          onClick=${() => setFilter(item.id)}
        >${item.label}</button>`)}
      </div>

      ${status === "loading" && html`<div class="grid" aria-busy="true">${[0, 1, 2, 3, 4, 5].map((item) => html`<div key=${item} class="skeleton"></div>`)}</div>`}
      ${status === "error" && html`<p class="notice">The catalog did not load. Check the connection and refresh.</p>`}
      ${status === "ready" && shown.length === 0 && html`<p class="notice">Nothing matches that search.</p>`}
      ${status === "ready" && shown.length > 0 && html`<p class="count">${shown.length} ${shown.length === 1 ? "product" : "products"}</p>`}
      ${status === "ready" && html`<section class="grid">
        ${shown.map((product) => html`<article key=${product.id} class="card">
          <div class="photo">
            <img src=${product.image} alt="" />
            <span class="tag">${categoryLabel(product.category)}</span>
            ${product.rating?.rate >= 4.5 && html`<span class="tag gold">Top rated</span>`}
          </div>
          <div class="card-body">
            <h2>${product.title}</h2>
            <p class="rating">${stars(product.rating?.rate || 0)} <span>${product.rating?.rate || "–"} · ${product.rating?.count || 0}</span></p>
            <div class="card-row">
              <strong>${money(product.price)}</strong>
              <button type="button" class="add" onClick=${() => onAdd(product)}>${addedId === product.id ? "Added" : "Add"}</button>
            </div>
          </div>
        </article>`)}
      </section>`}
    </main>

    <footer class="colophon">Mercer is a practice storefront. No payment is taken.</footer>

    ${drawer && html`<div class="layer">
      <button class="scrim" type="button" aria-label="Close cart" onClick=${() => setDrawer(false)}></button>
      <aside class="drawer" role="dialog" aria-label="Shopping cart">
        <div class="drawer-head">
          <h2>Cart</h2>
          <button type="button" class="quiet" onClick=${() => setDrawer(false)}>Close</button>
        </div>
        ${cart.length === 0 && html`<p class="empty">The cart is empty.</p>`}
        <ul class="lines">
          ${cart.map((item) => html`<li key=${item.id}>
            <img src=${item.image} alt="" />
            <div>
              <p class="line-title">${item.title}</p>
              <p class="line-meta">${money(item.price)}</p>
              <div class="qty">
                <button type="button" aria-label="Decrease quantity" onClick=${() => changeCart(updateQuantity(cart, item.id, item.quantity - 1))}>−</button>
                <span>${item.quantity}</span>
                <button type="button" aria-label="Increase quantity" onClick=${() => changeCart(updateQuantity(cart, item.id, item.quantity + 1))}>+</button>
              </div>
            </div>
            <div class="line-end">
              <strong>${money(item.price * item.quantity)}</strong>
              <button type="button" class="text" onClick=${() => changeCart(removeFromCart(cart, item.id))}>Remove</button>
            </div>
          </li>`)}
        </ul>
        <div class="totals">
          <p><span>Subtotal</span><span>${money(totals.subtotal)}</span></p>
          <p><span>Shipping</span><span>${totals.shipping === 0 ? "Free" : money(totals.shipping)}</span></p>
          <p><span>Tax 8%</span><span>${money(totals.tax)}</span></p>
          ${totals.subtotal > 0 && totals.subtotal < 100 && html`<p class="hint">Add ${money(100 - totals.subtotal)} for free shipping.</p>`}
          <p class="grand"><span>Total</span><span>${money(totals.total)}</span></p>
          <button type="button" class="checkout" disabled=${cart.length === 0} onClick=${() => { setDrawer(false); setOrder(null); setCheckout(true); }}>Checkout</button>
        </div>
      </aside>
    </div>`}

    ${checkout && html`<div class="layer center">
      <button class="scrim" type="button" aria-label="Close checkout" onClick=${() => setCheckout(false)}></button>
      <section class="modal" role="dialog" aria-labelledby="checkout-title">
        ${order
          ? html`<p class="eyebrow">Confirmed</p>
              <h2 id="checkout-title">Order ${order.number}</h2>
              <p>The practice order is recorded for ${money(order.total)}. Nothing was charged.</p>
              <button type="button" class="checkout" onClick=${() => setCheckout(false)}>Keep browsing</button>`
          : html`<p class="eyebrow">Checkout</p>
              <h2 id="checkout-title">Place a practice order</h2>
              <p>Subtotal ${money(totals.subtotal)}, shipping ${totals.shipping === 0 ? "free" : money(totals.shipping)}, tax ${money(totals.tax)}.</p>
              <p class="grand"><span>Due</span><span>${money(totals.total)}</span></p>
              <div class="modal-actions">
                <button type="button" class="quiet" onClick=${() => setCheckout(false)}>Back</button>
                <button type="button" class="checkout" onClick=${placeOrder}>Confirm order</button>
              </div>`}
      </section>
    </div>`}
  </div>`;
}

createRoot(document.querySelector("#root")).render(html`<${App} />`);
