import type { Option, Product } from './shopify';

// An optional product list kept on this computer, never committed: src/data/catalogue.local.json,
// with a photo for each variant at public/catalogue/<handle>--<code>.jpg. It replaces the sample
// products in the demo. Prices are recommended retail prices including VAT.
type Entry = {
  handle: string;
  title: string;
  productType: string;
  vendor: string;
  description: string;
  options: Option[];
  variants: { code: string; options: Record<string, string>; price: number | null }[];
};

const files = import.meta.glob<Entry[]>('../data/catalogue.local.json', { eager: true, import: 'default' });
const money = (amount: number) => ({ amount: amount.toFixed(2), currencyCode: 'GBP' });

export const localProducts: Product[] = Object.values(files).flat().map((entry) => {
  const variants = entry.variants.map((variant) => ({
    id: variant.code,
    title: Object.values(variant.options).join(' / '),
    availableForSale: false,
    price: variant.price === null ? null : money(variant.price),
    selectedOptions: Object.entries(variant.options).map(([name, value]) => ({ name, value })),
    image: { url: `/catalogue/${entry.handle}--${variant.code}.jpg`, altText: entry.title, width: 1000, height: 1000 },
  }));
  const prices = entry.variants.flatMap((variant) => (variant.price === null ? [] : [variant.price]));
  return {
    handle: entry.handle,
    title: entry.title,
    productType: entry.productType,
    vendor: entry.vendor,
    description: entry.description,
    options: entry.options.map((option) => ({
      name: option.name,
      optionValues: option.optionValues.map((value) => {
        const first = variants.find((variant) => variant.selectedOptions.some((o) => o.name === option.name && o.value === value.name));
        return { ...value, firstSelectableVariant: first && { id: first.id, image: first.image } };
      }),
    })),
    createdAt: '',
    featuredImage: variants[0].image,
    priceRange: prices.length
      ? { minVariantPrice: money(Math.min(...prices)), maxVariantPrice: money(Math.max(...prices)) }
      : null,
    variants: { nodes: variants },
    preview: true,
  };
});
