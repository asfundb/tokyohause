// A product's brand is its "Vendor" field in Shopify.

// Brands for the demo only. The sample products aren't really made by them.
export const demoBrands: Record<string, string[]> = {
  Penco: ['Fine-Tip Gel Pen', 'Gel Pen', 'Mechanical Pencil', 'Eraser', 'Page-Clip Bookmark'],
  Midori: ['Letter Set', 'Washi Tape', 'Sticker Sheet', 'Vinyl Sticker Sheet', 'Sticky Notes'],
  'MD Paper': ['Journal', 'Undated Weekly Planner', 'Tear-Off Memo Pad'],
  'Traveler’s Company': ['Pocket Notebook', 'Zippered Pencil Case'],
};

// Lets "travellers" find "Traveler’s".
export const brandSearchKey = (text: string) =>
  text.toLowerCase().replace(/['’]/g, '').replace(/traveller/g, 'traveler');

export const brandSlug = (name: string) =>
  name.normalize('NFKD').replace(/['’]/g, '').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '');

export function listBrands(products: { vendor: string }[]) {
  const counts = new Map<string, number>();
  for (const { vendor } of products) if (vendor) counts.set(vendor, (counts.get(vendor) ?? 0) + 1);
  return [...counts]
    .map(([name, count]) => ({ name, count, slug: brandSlug(name) }))
    .sort((a, b) => a.name.localeCompare(b.name));
}
