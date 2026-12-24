// Interaction layer for the shop. Everything here is an extra: links and forms work without it.
// Listeners sit on the document so they keep working after parts of a page are swapped.

const calm = matchMedia('(prefers-reduced-motion: reduce)');
const find = <T extends Element = HTMLElement>(selector: string, root: ParentNode = document) => root.querySelector<T>(selector);

const announcer = document.body.appendChild(Object.assign(document.createElement('p'), { className: 'sr' }));
announcer.setAttribute('role', 'status');
const announce = (message: string) => { announcer.textContent = message; };

// A thin line along the top, only when something takes long enough to notice.
const bar = find('.progress');
let timer: number | undefined;
const wait = () => {
  clearTimeout(timer);
  timer = window.setTimeout(() => bar?.classList.add('on'), 150);
};
const rest = () => {
  clearTimeout(timer);
  bar?.classList.remove('on');
};
addEventListener('pageshow', rest);

const plainClick = (event: MouseEvent) => !event.defaultPrevented && event.button === 0 && !(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey);

const fetchPage = async (url: string) => {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${response.status}`);
  return new DOMParser().parseFromString(await response.text(), 'text/html');
};
const swap = (change: () => void) => {
  if (calm.matches || !document.startViewTransition) change();
  else document.startViewTransition(change);
};
const decode = (src: string) => {
  const image = new Image();
  image.src = src;
  return image.decode().catch(() => {});
};

// Colour and size choices change the product in place.
let latest = 0;
async function choose(link: HTMLAnchorElement) {
  const request = ++latest;
  const url = link.href;
  const info = find('[data-info]')!;
  const label = link.title;
  info.setAttribute('aria-busy', 'true');
  wait();
  try {
    const page = await fetchPage(url);
    const next = find('[data-info]', page)!;
    const photo = find('.product > .frame', page)!;
    const src = find('img', photo)?.getAttribute('src');
    if (src) await decode(src);
    if (request !== latest) return;
    swap(() => {
      find('.product > .frame')!.replaceChildren(...photo.childNodes);
      info.replaceChildren(...next.childNodes);
      enhanceSteppers();
      find<HTMLAnchorElement>(`.option a[title="${CSS.escape(label)}"]`)?.focus({ preventScroll: true });
    });
    history.replaceState(null, '', url);
    announce(`${label}, ${find('.price', next)?.textContent ?? ''}`);
  } catch {
    location.href = url;
  } finally {
    if (request === latest) {
      info.removeAttribute('aria-busy');
      rest();
    }
  }
}

// Filtering and sorting keep your place.
async function refine(url: string, push = true) {
  const request = ++latest;
  const listing = find('.listing')!;
  listing.setAttribute('aria-busy', 'true');
  wait();
  try {
    const page = await fetchPage(url);
    if (request !== latest) return;
    const next = find('.listing', page)!;
    swap(() => {
      listing.replaceWith(next);
      const top = next.lastElementChild!.getBoundingClientRect().top;
      if (top < 0) scrollBy({ top: top - 8 });
    });
    if (push) history.pushState({ refine: true }, '', url);
    announce(find('.toolbar p', next)?.textContent ?? '');
  } catch {
    location.href = url;
  } finally {
    if (request === latest) {
      listing.removeAttribute('aria-busy');
      rest();
    }
  }
}
let shown = location.pathname + location.search;
addEventListener('popstate', () => {
  if (find('.listing')) refine(location.href, false);
});

// Pointing at a colour dot shows the card in that colour.
function preview(dot: HTMLElement) {
  const card = dot.closest<HTMLAnchorElement>('a')!;
  const image = find<HTMLImageElement>('.frame img', card);
  if (!image || !dot.dataset.image) return;
  image.src = dot.dataset.image;
  if (dot.dataset.variant) card.setAttribute('href', `${card.pathname}?v=${encodeURIComponent(dot.dataset.variant)}`);
  dot.parentElement!.querySelectorAll('.picked').forEach((other) => other.classList.remove('picked'));
  dot.classList.add('picked');
}
document.addEventListener('pointerover', (event) => {
  const dot = (event.target as Element).closest<HTMLElement>('.dots [data-image]');
  if (dot && event.pointerType === 'mouse') preview(dot);
});

document.addEventListener('click', (event) => {
  const target = event.target as Element;
  // Menus close when you click elsewhere.
  document.querySelectorAll<HTMLDetailsElement>('details.sort[open], details.menu[open]').forEach((details) => {
    if (!details.contains(target)) details.open = false;
  });

  const dot = target.closest<HTMLElement>('.dots [data-image]');
  if (dot) {
    event.preventDefault();
    preview(dot);
    return;
  }

  const step = target.closest<HTMLButtonElement>('.stepper button');
  if (step) {
    const input = find<HTMLInputElement>('input', step.parentElement!)!;
    input.value = String(Math.min(Number(input.max || 99), Math.max(Number(input.min || 0), Number(input.value) + Number(step.dataset.step))));
    limit(step.parentElement!);
    return;
  }

  const link = target.closest<HTMLAnchorElement>('a[href]');
  if (!link || !plainClick(event) || link.target || link.origin !== location.origin) return;
  if (link.closest('.option')) {
    event.preventDefault();
    choose(link);
  } else if (link.closest('.filters, .sort') && link.pathname === location.pathname) {
    event.preventDefault();
    refine(link.href);
  } else if (link.pathname + link.search !== shown) {
    wait();
  }
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    const open = find<HTMLDetailsElement>('details.sort[open], details.menu[open]');
    if (open) {
      open.open = false;
      find('summary', open)?.focus();
    }
  }
  // "/" jumps to search.
  const typing = (event.target as Element).closest('input, textarea, select, [contenteditable]');
  const box = find<HTMLInputElement>('.bar > .search input');
  if (event.key === '/' && !typing && box?.offsetParent) {
    event.preventDefault();
    box.focus();
  }
});

// Plus and minus either side of each quantity box.
const limit = (stepper: Element) => {
  const input = find<HTMLInputElement>('input', stepper)!;
  const [less, more] = stepper.querySelectorAll('button');
  less.disabled = Number(input.value) <= Number(input.min || 0);
  more.disabled = Number(input.value) >= Number(input.max || 99);
};
function enhanceSteppers() {
  document.querySelectorAll<HTMLInputElement>('input[name="quantity"][type="number"]').forEach((input) => {
    if (input.closest('.stepper')) return;
    const stepper = Object.assign(document.createElement('span'), { className: 'stepper' });
    const button = (step: number, label: string, text: string) => {
      const element = Object.assign(document.createElement('button'), { type: 'button', textContent: text });
      element.dataset.step = String(step);
      element.setAttribute('aria-label', label);
      return element;
    };
    input.replaceWith(stepper);
    stepper.append(button(-1, 'One fewer', '−'), input, button(1, 'One more', '+'));
    limit(stepper);
  });
}
document.addEventListener('input', (event) => {
  const stepper = (event.target as Element).closest('.stepper');
  if (stepper) limit(stepper);
});
enhanceSteppers();

// Adding to the basket happens without leaving the page.
async function add(form: HTMLFormElement, button: HTMLButtonElement) {
  const text = button.textContent;
  button.setAttribute('aria-busy', 'true');
  button.disabled = true;
  button.textContent = 'Adding';
  form.querySelector('.done, .status')?.remove();
  try {
    const response = await fetch(form.action, { method: 'POST', body: new URLSearchParams(new FormData(form) as unknown as Record<string, string>) });
    if (!response.ok || new URL(response.url).searchParams.has('error')) throw new Error('basket');
    const page = new DOMParser().parseFromString(await response.text(), 'text/html');
    const count = find('.tools a[href="/cart"]', page)?.textContent;
    const basket = find('.tools a[href="/cart"]');
    if (count && basket) {
      basket.textContent = count;
      basket.classList.remove('bump');
      requestAnimationFrame(() => basket.classList.add('bump'));
    }
    const done = Object.assign(document.createElement('p'), { className: 'done' });
    done.append('Added to your basket. ', Object.assign(document.createElement('a'), { href: '/cart', textContent: 'View basket' }));
    form.append(done);
    announce('Added to your basket');
  } catch {
    const problem = Object.assign(document.createElement('p'), { className: 'status', textContent: 'We couldn’t add that. Please try again.' });
    problem.dataset.state = 'error';
    problem.setAttribute('role', 'alert');
    form.append(problem);
  } finally {
    button.textContent = text;
    button.disabled = false;
    button.removeAttribute('aria-busy');
  }
}

document.addEventListener('submit', (event) => {
  if (event.defaultPrevented) return;
  const form = event.target as HTMLFormElement;
  const button = (event.submitter ?? find('button[type="submit"]', form)) as HTMLButtonElement;
  if (form.matches('.buy')) {
    event.preventDefault();
    add(form, button);
    return;
  }
  // Basket changes: show that the press registered, and slide a removed line away first.
  const line = form.closest('.lines li');
  if (line) {
    button.setAttribute('aria-busy', 'true');
    if (button.classList.contains('link') && !calm.matches) {
      event.preventDefault();
      line.classList.add('leaving');
      setTimeout(() => form.submit(), 280);
    }
  }
  wait();
});
addEventListener('pageshow', () => {
  shown = location.pathname + location.search;
  document.querySelectorAll('.lines [aria-busy]').forEach((element) => element.removeAttribute('aria-busy'));
  document.querySelectorAll('.leaving').forEach((element) => element.classList.remove('leaving'));
});

// Suggestions while you type in any search box.
type Suggestion = { handle: string; title: string; vendor: string; price: string; image: string | null };
document.querySelectorAll<HTMLFormElement>('form.search').forEach((form, index) => {
  const input = find<HTMLInputElement>('input', form)!;
  const list = Object.assign(document.createElement('ul'), { className: 'suggest', id: `suggest-${index}`, hidden: true });
  form.append(list);
  input.setAttribute('autocomplete', 'off');
  input.setAttribute('role', 'combobox');
  input.setAttribute('aria-autocomplete', 'list');
  input.setAttribute('aria-controls', list.id);
  input.setAttribute('aria-expanded', 'false');

  let delay: number | undefined;
  let asked = '';
  let active = -1;
  const options = () => [...list.querySelectorAll<HTMLAnchorElement>('a')];
  const show = (open: boolean) => {
    list.hidden = !open;
    input.setAttribute('aria-expanded', String(open));
    if (!open) {
      active = -1;
      input.removeAttribute('aria-activedescendant');
    }
  };
  const render = (results: Suggestion[], term: string) => {
    const items = results.map((result, position) => {
      const link = Object.assign(document.createElement('a'), { href: `/shop/${result.handle}`, id: `${list.id}-${position}` });
      link.setAttribute('role', 'option');
      const image = Object.assign(document.createElement('img'), { src: result.image ?? '', alt: '' });
      const name = document.createElement('span');
      name.append(result.title, Object.assign(document.createElement('small'), { textContent: result.vendor }));
      link.append(image, name, Object.assign(document.createElement('span'), { textContent: result.price }));
      const item = document.createElement('li');
      item.append(link);
      return item;
    });
    const last = document.createElement('li');
    if (results.length) {
      const all = Object.assign(document.createElement('a'), { className: 'all', href: `/search?q=${encodeURIComponent(term)}`, id: `${list.id}-all`, textContent: `See all results for “${term}”` });
      all.setAttribute('role', 'option');
      last.append(all);
    } else {
      last.append(Object.assign(document.createElement('span'), { className: 'none', textContent: 'Nothing matches yet. Try a shorter word.' }));
    }
    list.setAttribute('role', 'listbox');
    list.replaceChildren(...items, last);
    active = -1;
    show(true);
    announce(results.length ? `${results.length} suggestions` : 'No suggestions');
  };

  input.addEventListener('input', () => {
    clearTimeout(delay);
    const term = input.value.trim();
    asked = term;
    if (term.length < 2) return show(false);
    delay = window.setTimeout(async () => {
      try {
        const response = await fetch(`/api/suggest?q=${encodeURIComponent(term)}`);
        const results: Suggestion[] = await response.json();
        if (term === asked) render(results, term);
      } catch {
        show(false);
      }
    }, 180);
  });
  input.addEventListener('keydown', (event) => {
    const all = options();
    if (event.key === 'Escape' && !list.hidden) {
      event.preventDefault();
      event.stopPropagation();
      return show(false);
    }
    if (list.hidden || !all.length) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      active = (active + (event.key === 'ArrowDown' ? 1 : active < 0 ? 0 : -1) + all.length) % all.length;
      all.forEach((option, position) => option.setAttribute('aria-selected', String(position === active)));
      input.setAttribute('aria-activedescendant', all[active].id);
    } else if (event.key === 'Enter' && active >= 0) {
      event.preventDefault();
      all[active].click();
    }
  });
  input.addEventListener('focus', () => {
    if (list.children.length && input.value.trim().length >= 2) show(true);
  });
  form.addEventListener('focusout', (event) => {
    if (!form.contains(event.relatedTarget as Node | null)) show(false);
  });
  // Keeps focus in the box while a suggestion is clicked.
  list.addEventListener('pointerdown', (event) => event.preventDefault());
});
