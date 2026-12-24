import { SHOPIFY_COLLECTION, SHOPIFY_PRIVATE_TOKEN, SHOPIFY_STORE_DOMAIN } from 'astro:env/server';

const API_VERSION = '2026-10';
const DEMO_DOMAIN = 'japanese-snacks-stationery-sculpted.mock.shop';

export const isDemo = !SHOPIFY_STORE_DOMAIN;
const collection = SHOPIFY_COLLECTION ?? (isDemo ? 'stationery-and-home-goods' : 'all');

export type Money = { amount: string; currencyCode: string };
export type Image = { url: string; altText: string | null; width: number; height: number };
export type ProductSummary = {
  handle: string;
  title: string;
  featuredImage: Image | null;
  priceRange: { minVariantPrice: Money; maxVariantPrice: Money };
};
export type Variant = { id: string; title: string; availableForSale: boolean; price: Money };
export type Product = ProductSummary & { description: string; variants: { nodes: Variant[] } };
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
const SUMMARY = `handle title featuredImage { ${IMAGE} } priceRange { minVariantPrice { ${MONEY} } maxVariantPrice { ${MONEY} } }`;
const CART = `id checkoutUrl totalQuantity cost { subtotalAmount { ${MONEY} } }
  lines(first: 100) { nodes { id quantity cost { totalAmount { ${MONEY} } }
    merchandise { ... on ProductVariant { title image { ${IMAGE} } product { handle title } } } } }`;

export async function getProducts(): Promise<ProductSummary[]> {
  if (collection === 'all') {
    const data = await storefront<{ products: { nodes: ProductSummary[] } }>(`{ products(first: 100) { nodes { ${SUMMARY} } } }`);
    return data.products.nodes;
  }
  const data = await storefront<{ collection: { products: { nodes: ProductSummary[] } } | null }>(
    `query($handle: String!) { collection(handle: $handle) { products(first: 100) { nodes { ${SUMMARY} } } } }`,
    { handle: collection },
  );
  return data.collection?.products.nodes ?? [];
}

export async function getProduct(handle: string): Promise<Product | null> {
  const data = await storefront<{ product: Product | null }>(
    `query($handle: String!) { product(handle: $handle) { ${SUMMARY} description
      variants(first: 100) { nodes { id title availableForSale price { ${MONEY} } } } } }`,
    { handle },
  );
  return data.product;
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
  const sized = new URL(url);
  sized.searchParams.set('width', String(width));
  return sized.href;
};

export const CART_COOKIE = 'cart';
