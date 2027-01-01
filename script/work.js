// Leave rows automatic until all the cards in this grid have a height.
const grids = document.querySelectorAll('.thumb-grid');
for (const grid of grids) {
  const cards = [...grid.querySelectorAll('.thumb')];
  const row = 8;

  function layout() {
    const gap = parseFloat(getComputedStyle(grid).rowGap);
    const heights = cards.map(card => card.getBoundingClientRect().height);
    if (!Number.isFinite(gap) || heights.some(height => !height)) {
      grid.style.removeProperty('--thumbnail-row');
      cards.forEach(card => card.style.removeProperty('grid-row-end'));
      return;
    }
    cards.forEach((card, index) => {
      const span = Math.ceil((heights[index] + gap) / (row + gap));
      card.style.gridRowEnd = 'span ' + span;
    });
    grid.style.setProperty('--thumbnail-row', row + 'px');
  }

  layout();
  window.addEventListener('load', layout, { once: true });
  if ('ResizeObserver' in window) {
    const observer = new ResizeObserver(layout);
    cards.forEach(card => observer.observe(card));
  } else {
    window.addEventListener('resize', layout);
  }
}

if (grids.length) {
  const url = new URL(location.href);
  const target = url.searchParams.get('returnTo');
  const returnCard = document.getElementById(target || url.hash.slice(1));
  if (target && returnCard?.matches('.thumb-grid .thumb') && navigationType === 'navigate') {
    returnCard.focus({ preventScroll: true });
  }

  // Keep the selected thumbnail at the same height in the viewport on return.
  const returnKey = 'thumbnail:' + location.pathname;
  document.addEventListener('click', event => {
    const card = event.target.closest('.thumb-grid .thumb');
    if (!card || event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    try {
      sessionStorage.setItem(returnKey, JSON.stringify({
        id: card.id,
        top: card.getBoundingClientRect().top
      }));
    } catch {
      // The Back link still points to this thumbnail.
    }
  });

  window.addEventListener('pageshow', async event => {
    let saved;
    try {
      saved = JSON.parse(sessionStorage.getItem(returnKey));
      sessionStorage.removeItem(returnKey);
    } catch {
      // Direct links and restricted storage use the thumbnail itself.
    }
    if (event.persisted || navigationType === 'back_forward' || navigationType === 'reload') return;
    const card = returnCard;
    if (!card?.matches('.thumb-grid .thumb')) return;
    if (document.fonts) await document.fonts.ready;
    requestAnimationFrame(() => {
      const rect = card.getBoundingClientRect();
      if (saved?.id === card.id && Number.isFinite(saved.top) &&
          saved.top < window.innerHeight && saved.top + rect.height > 0) {
        window.scrollBy(0, rect.top - saved.top);
      } else {
        card.scrollIntoView({ block: 'center' });
      }
      const focusCard = () => {
        if (document.activeElement.matches('body, .work-skip, #work-content')) {
          card.focus({ preventScroll: true });
        }
        if (target && !location.hash) {
          url.searchParams.delete('returnTo');
          url.hash = card.id;
          history.replaceState(history.state, '', url);
        }
      };
      if (target) setTimeout(focusCard, 450);
      else focusCard();
    });
  });
}
