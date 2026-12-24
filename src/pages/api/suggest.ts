import type { APIRoute } from 'astro';
import { formatMoney, imageAt, searchProducts } from '../../lib/shopify';

export const prerender = false;

// The first few matches for the search box's suggestions.
export const GET: APIRoute = async ({ url }) => {
  const term = (url.searchParams.get('q') ?? '').trim().slice(0, 100);
  try {
    const found = term.length < 2 ? [] : await searchProducts(term);
    return Response.json(found.slice(0, 5).map((product) => ({
      handle: product.handle,
      title: product.title,
      vendor: product.vendor,
      price: product.priceRange ? formatMoney(product.priceRange.minVariantPrice) : '',
      image: product.featuredImage ? imageAt(product.featuredImage.url, 120) : null,
    })));
  } catch (error) {
    console.error('Suggestions failed', error);
    return Response.json([], { status: 502 });
  }
};
