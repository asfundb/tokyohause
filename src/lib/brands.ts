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

// The brands linked in the header.
export const navBrands = ['Penco', 'Midori', 'MD Paper', 'Traveler’s Company'];

// Introductions, keyed by brand page address. A brand without one shows none.
export const brandIntros: Record<string, { short: string; long: string }> = {
  penco: {
    short: 'Bright, hard-wearing desk goods with a retro streak.',
    long: 'Penco is a line from Hightide, a stationery maker in Fukuoka. Its pens, clipboards and storage borrow from old American office supplies, in cheerful colours and sturdy materials.',
  },
  midori: {
    short: 'Thoughtful paper goods for letters, lists and decorating.',
    long: 'Midori is a Japanese stationery brand from Designphil. Its letter sets, stickers and small desk tools are quietly clever, with a lot of care given to paper.',
  },
  'md-paper': {
    short: 'Plain, lovely notebooks built around the paper itself.',
    long: 'MD Paper is Midori’s own writing paper and the notebooks made from it. The design is deliberately bare, so attention goes to how the page feels under a pen.',
  },
  'travelers-company': {
    short: 'Leather notebooks with refills, made to travel and age well.',
    long: 'Traveler’s Company makes the Traveler’s Notebook: a simple leather cover held with an elastic band, filled with whichever refills you like. It is meant to pick up marks and become your own.',
  },
};
