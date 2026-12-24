import { brandSearchKey, demoBrands } from './brands';
import { categories } from './categories';
import { localProducts } from './local-catalogue';
import { SHOPIFY_PRIVATE_TOKEN, SHOPIFY_STORE_DOMAIN } from 'astro:env/server';

const API_VERSION = '2026-10';
const DEMO_DOMAIN = 'snacks-and-stationery-murmure.mock.shop';

export const isDemo = !SHOPIFY_STORE_DOMAIN;
const useLocal = isDemo && localProducts.length > 0;
// The demo catalogue also sells snacks, so only its stationery is shown.
const demoTypes = new Set(categories.flatMap((category) => category.demoTypes));
const withBrand = <T extends ProductSummary>(product: T): T => {
  if (!isDemo) return product;
  const brand = Object.entries(demoBrands).find(([, types]) => types.includes(product.productType));
  return { ...product, vendor: brand?.[0] ?? product.vendor };
};
const shown = <T extends ProductSummary>(products: T[]) =>
  (isDemo ? products.filter((product) => demoTypes.has(product.productType)) : products).map(withBrand);

export type Money = { amount: string; currencyCode: string };
export type Image = { url: string; altText: string | null; width: number; height: number };
export type OptionValue = {
  name: string;
  swatch: { color: string | null } | null;
  // Used to preview a colour on a product card.
  firstSelectableVariant?: { id: string; image: { url: string } | null } | null;
};
export type Option = { name: string; optionValues: OptionValue[] };
export type ProductSummary = {
  options: Option[];
  handle: string;
  title: string;
  productType: string;
  vendor: string;
  createdAt: string;
  featuredImage: Image | null;
  // Null for a listing that has no price yet.
  priceRange: { minVariantPrice: Money; maxVariantPrice: Money } | null;
};
export type Variant = {
  id: string;
  title: string;
  availableForSale: boolean;
  price: Money | null;
  selectedOptions: { name: string; value: string }[];
  image: Image | null;
};
// `preview` marks a listing from the local list, which can't be bought.
export type Product = ProductSummary & { description: string; variants: { nodes: Variant[] }; preview?: boolean };
export type CartLine = {
  id: string;
  quantity: number;
  cost: { totalAmount: Money };
  merchandise: { title: string; image: Image | null; product: { handle: string; title: string } };
};
export type Cart = {
  id: string;
  checkoutUrl: string;
  totalQuantity: number;
  cost: { subtotalAmount: Money };
  lines: { nodes: CartLine[] };
};

async function storefront<T>(query: string, variables: Record<string, unknown> = {}, buyerIp?: string): Promise<T> {
  const headers: Record<string, string> = { 'content-type': 'application/json' };
  if (!isDemo && SHOPIFY_PRIVATE_TOKEN) headers['Shopify-Storefront-Private-Token'] = SHOPIFY_PRIVATE_TOKEN;
  if (!isDemo && buyerIp) headers['Shopify-Storefront-Buyer-IP'] = buyerIp;

  const response = await fetch(`https://${SHOPIFY_STORE_DOMAIN ?? DEMO_DOMAIN}/api/${API_VERSION}/graphql.json`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ query, variables }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw new Error(`Shopify responded ${response.status}`);
  const { data, errors } = await response.json();
  if (errors?.length) throw new Error(errors.map((e: { message: string }) => e.message).join('; '));
  return data as T;
}

const MONEY = 'amount currencyCode';
const IMAGE = 'url altText width height';
const SUMMARY = `handle title productType vendor createdAt options { name optionValues { name swatch { color } firstSelectableVariant { id image { url } } } } featuredImage { ${IMAGE} } priceRange { minVariantPrice { ${MONEY} } maxVariantPrice { ${MONEY} } }`;
const CART = `id checkoutUrl totalQuantity cost { subtotalAmount { ${MONEY} } }
  lines(first: 100) { nodes { id quantity cost { totalAmount { ${MONEY} } }
    merchandise { ... on ProductVariant { title image { ${IMAGE} } product { handle title } } } } }`;

/** Every product, newest first. */
export async function getProducts(): Promise<ProductSummary[]> {
  if (useLocal) return localProducts;
  const all: ProductSummary[] = [];
  let after: string | null = null;
  // Shopify returns at most 250 at a time. Twenty pages covers 5,000 products.
  for (let page = 0; page < 20; page++) {
    const data: { products: { nodes: ProductSummary[]; pageInfo: { hasNextPage: boolean; endCursor: string } } } =
      await storefront(
        `query($after: String) { products(first: 250, after: $after) { nodes { ${SUMMARY} } pageInfo { hasNextPage endCursor } } }`,
        { after },
      );
    all.push(...data.products.nodes);
    if (!data.products.pageInfo.hasNextPage) break;
    after = data.products.pageInfo.endCursor;
  }
  return shown(all).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function getCategoryProducts(handle: string): Promise<ProductSummary[]> {
  const category = categories.find((item) => item.handle === handle);
  if (isDemo) return (await getProducts()).filter((product) => category?.demoTypes.includes(product.productType));
  const data = await storefront<{ collection: { products: { nodes: ProductSummary[] } } | null }>(
    `query($handle: String!) { collection(handle: $handle) { products(first: 100) { nodes { ${SUMMARY} } } } }`,
    { handle },
  );
  return data.collection?.products.nodes ?? [];
}

export async function searchProducts(term: string): Promise<ProductSummary[]> {
  if (useLocal) {
    const words = brandSearchKey(term).split(/\s+/).filter(Boolean);
    return localProducts.filter((product) => {
      const values = product.options.flatMap((option) => option.optionValues.map((value) => value.name));
      const text = brandSearchKey(`${product.vendor} ${product.title} ${product.productType} ${values.join(' ')}`);
      return words.every((word) => text.includes(word));
    });
  }
  const [data, all] = await Promise.all([
    storefront<{ search: { nodes: ProductSummary[] } }>(
      `query($term: String!) { search(query: $term, types: PRODUCT, first: 50) { nodes { ... on Product { ${SUMMARY} } } } }`,
      { term },
    ),
    getProducts(),
  ]);
  const wanted = brandSearchKey(term);
  const byBrand = all.filter((product) => brandSearchKey(product.vendor).includes(wanted));
  const results = [...byBrand, ...shown(data.search.nodes)];
  return [...new Map(results.map((product) => [product.handle, product])).values()];
}

export async function getProduct(handle: string): Promise<Product | null> {
  if (useLocal) return localProducts.find((product) => product.handle === handle) ?? null;
  const data = await storefront<{ product: Product | null }>(
    `query($handle: String!) { product(handle: $handle) { ${SUMMARY} description
      variants(first: 250) { nodes { id title availableForSale price { ${MONEY} }
        selectedOptions { name value } image { ${IMAGE} } } } } }`,
    { handle },
  );
  return data.product && withBrand(data.product);
}

export async function getCart(id: string, buyerIp?: string): Promise<Cart | null> {
  const data = await storefront<{ cart: Cart | null }>(`query($id: ID!) { cart(id: $id) { ${CART} } }`, { id }, buyerIp);
  return data.cart;
}

type CartResult = { result: { cart: Cart | null; userErrors: { message: string }[] } };

async function mutateCart(mutation: string, variables: Record<string, unknown>, buyerIp?: string): Promise<Cart> {
  const { result } = await storefront<CartResult>(mutation, variables, buyerIp);
  if (!result.cart || result.userErrors.length) throw new Error(result.userErrors[0]?.message ?? 'Basket not found');
  return result.cart;
}

const PAYLOAD = `cart { ${CART} } userErrors { message }`;

export const createCart = (variantId: string, quantity: number, ip?: string) =>
  mutateCart(
    `mutation($lines: [CartLineInput!]) { result: cartCreate(input: { lines: $lines }) { ${PAYLOAD} } }`,
    { lines: [{ merchandiseId: variantId, quantity }] },
    ip,
  );

export const addLine = (cartId: string, variantId: string, quantity: number, ip?: string) =>
  mutateCart(
    `mutation($cartId: ID!, $lines: [CartLineInput!]!) { result: cartLinesAdd(cartId: $cartId, lines: $lines) { ${PAYLOAD} } }`,
    { cartId, lines: [{ merchandiseId: variantId, quantity }] },
    ip,
  );

export const updateLine = (cartId: string, lineId: string, quantity: number, ip?: string) =>
  mutateCart(
    `mutation($cartId: ID!, $lines: [CartLineUpdateInput!]!) { result: cartLinesUpdate(cartId: $cartId, lines: $lines) { ${PAYLOAD} } }`,
    { cartId, lines: [{ id: lineId, quantity }] },
    ip,
  );

export const formatMoney = ({ amount, currencyCode }: Money) =>
  new Intl.NumberFormat('en-GB', { style: 'currency', currency: currencyCode }).format(Number(amount));

export const imageAt = (url: string, width: number) => {
  if (url.startsWith('/')) return url;
  const sized = new URL(url);
  sized.searchParams.set('width', String(width));
  return sized.href;
};

export const CART_COOKIE = 'cart';
