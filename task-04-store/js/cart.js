const STORAGE_KEY = "task-04-store.cart";

export function loadCart() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (!Array.isArray(saved)) return [];
    return saved.filter((item) => item && item.id && item.quantity > 0);
  } catch {
    return [];
  }
}

export function saveCart(items) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
}

export function addToCart(items, product) {
  const existing = items.find((item) => item.id === product.id);
  if (existing) {
    return items.map((item) => (
      item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item
    ));
  }
  return [
    ...items,
    {
      id: product.id,
      title: product.title,
      price: product.price,
      image: product.image,
      category: product.category,
      quantity: 1
    }
  ];
}

export function removeFromCart(items, id) {
  return items.filter((item) => item.id !== id);
}

export function updateQuantity(items, id, quantity) {
  const next = Math.floor(Number(quantity));
  if (!Number.isFinite(next) || next < 1) return removeFromCart(items, id);
  return items.map((item) => (item.id === id ? { ...item, quantity: next } : item));
}
