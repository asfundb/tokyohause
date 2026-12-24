import type { APIRoute } from 'astro';
import { SHOP_OPEN } from 'astro:env/server';
import { addLine, CART_COOKIE, createCart, getCart, updateLine } from '../../lib/shopify';

export const prerender = false;

// Plain form posts, so the basket works without JavaScript.
export const POST: APIRoute = async ({ request, cookies, redirect, clientAddress }) => {
  const form = await request.formData().catch(() => null);
  if (!form) return redirect('/cart', 303);

  const variantId = String(form.get('variantId') ?? '');
  const lineId = String(form.get('lineId') ?? '');
  const quantity = Math.min(99, Math.max(0, Math.trunc(Number(form.get('quantity') ?? 1)) || 0));

  try {
    const savedId = cookies.get(CART_COOKIE)?.value;
    const existing = savedId ? await getCart(savedId, clientAddress) : null;

    if (lineId && existing) {
      await updateLine(existing.id, lineId, quantity, clientAddress);
    } else if (variantId && quantity > 0 && SHOP_OPEN === 'true') {
      const cart = existing
        ? await addLine(existing.id, variantId, quantity, clientAddress)
        : await createCart(variantId, quantity, clientAddress);
      cookies.set(CART_COOKIE, cart.id, {
        path: '/',
        httpOnly: true,
        sameSite: 'lax',
        secure: import.meta.env.PROD,
        maxAge: 60 * 60 * 24 * 14,
      });
    }
  } catch (error) {
    console.error('Basket update failed', error);
    return redirect('/cart?error=1', 303);
  }

  return redirect('/cart', 303);
};
