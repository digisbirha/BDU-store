const categoryTokenAliases = {
  lab: "laboratory",
  dorm: "asset",
  dormitory: "asset",
  hostel: "asset",
  asset: "asset",
  assets: "asset",
  cleaning: "facilities",
  janitorial: "facilities",
  electrical: "facilities",
};
const ignoredCategoryTokens = new Set(["and", "for", "of", "the", "item", "items", "material", "materials", "product", "products", "supply", "supplies"]);

const categoryTokens = (value) => new Set(
  String(value ?? "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .split(/[^a-z0-9]+/)
    .filter((token) => token && !ignoredCategoryTokens.has(token))
    .map((token) => categoryTokenAliases[token] || token),
);

export const suggestCategoryMatch = (sourceCategory, categories) => {
  const sourceTokens = categoryTokens(sourceCategory);
  if (!sourceTokens.size) return "";
  const matches = categories.filter((category) => {
    const activeTokens = categoryTokens(category.name);
    return [...sourceTokens].every((token) => activeTokens.has(token));
  });
  return matches.length === 1 ? matches[0].name : "";
};
