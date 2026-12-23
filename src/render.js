import { NAME, DISTRICTS, PLACES } from './content.js';

function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children.filter(Boolean));
  return node;
}

function renderBlock(block, headingTag) {
  const out = [];
  if (block.heading) out.push(el(headingTag, { textContent: block.heading }));
  if (block.text) out.push(el('p', { textContent: block.text }));
  if (block.list) out.push(el('ul', {}, ...block.list.map((t) => el('li', { textContent: t }))));
  if (block.tags) {
    out.push(el('ul', { className: 'tags' }, ...block.tags.map((t) => el('li', { textContent: t }))));
  }
  if (block.links) {
    out.push(
      el(
        'ul',
        { className: 'links' },
        ...block.links.map((l) =>
          el('li', {}, el('a', { href: l.href, textContent: l.label, target: '_blank', rel: 'noopener' }))
        )
      )
    );
  }
  return out;
}

const renderBlocks = (place, headingTag) => place.blocks.flatMap((b) => renderBlock(b, headingTag));

// Fiche ouverte depuis un bâtiment.
export function fillCard(dialog, place) {
  const district = DISTRICTS[place.district];
  dialog.style.setProperty('--sign', district.color);
  const close = el('button', { type: 'button', className: 'close', textContent: 'Fermer' });
  close.addEventListener('click', () => dialog.close());

  dialog.replaceChildren(
    el(
      'header',
      {},
      el('h2', { id: 'card-title', textContent: place.title }),
      place.org && el('p', { textContent: place.org }),
      place.period && el('p', { className: 'period', textContent: place.period })
    ),
    el('div', { className: 'card-body' }, ...renderBlocks(place, 'h3')),
    el('footer', {}, close)
  );
}

// Page complète, lisible sans jouer.
export function fillSimple(root) {
  root.replaceChildren(
    el('h1', { textContent: NAME }),
    ...Object.entries(DISTRICTS).map(([id, district]) => {
      const section = el('section', {}, el('h2', { textContent: district.label }));
      section.style.setProperty('--sign', district.color);
      for (const place of PLACES.filter((p) => p.district === id)) {
        section.append(
          el(
            'article',
            {},
            el('p', { className: 'period', textContent: place.period ?? '' }),
            el(
              'div',
              {},
              el('h3', { textContent: place.title }),
              place.org && el('p', { className: 'org', textContent: place.org }),
              ...renderBlocks(place, 'h4')
            )
          )
        );
      }
      return section;
    })
  );
}
