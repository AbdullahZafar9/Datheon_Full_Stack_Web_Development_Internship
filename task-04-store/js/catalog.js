export const FILTERS = [
  { id: "all", label: "All" },
  { id: "electronics", label: "Electronics" },
  { id: "jewelery", label: "Jewelry" },
  { id: "clothing", label: "Clothing" }
];

export function categoryLabel(category) {
  if (category === "electronics") return "Electronics";
  if (category === "jewelery") return "Jewelry";
  if (category === "men's clothing" || category === "women's clothing") return "Clothing";
  return "Goods";
}

export function matchesFilter(product, filter) {
  if (filter === "all") return true;
  if (filter === "clothing") {
    return product.category === "men's clothing" || product.category === "women's clothing";
  }
  return product.category === filter;
}

export function matchesQuery(product, query) {
  const needle = query.trim().toLowerCase();
  if (!needle) return true;
  return `${product.title} ${product.description} ${categoryLabel(product.category)}`.toLowerCase().includes(needle);
}
