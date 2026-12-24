import type { Product } from './shopify';

// An optional product list kept on this computer, never committed: src/data/catalogue.local.json,
// with a photo for each at public/catalogue/<handle>.jpg. It replaces the sample products in the demo.
type Entry = { handle: string; title: string; productType: string; vendor: string; description: string };

const files = import.meta.glob<Entry[]>('../data/catalogue.local.json', { eager: true, import: 'default' });

export const localProducts: Product[] = Object.values(files).flat().map((entry) => ({
  ...entry,
  createdAt: '',
  featuredImage: { url: `/catalogue/${entry.handle}.jpg`, altText: entry.title, width: 1000, height: 1000 },
  priceRange: null,
  variants: { nodes: [] },
}));
