export function applyRollingText(element) {
  const label = element.textContent;
  const rolling = document.createElement('span');
  rolling.className = 'bio-link-roll';
  rolling.setAttribute('aria-hidden', 'true');
  const characters = [...label];
  let index = 0;
  for (const character of characters) {
    const glyph = document.createElement('span');
    glyph.className = 'bio-roll-char';
    glyph.style.setProperty('--roll-delay', `${Math.round(index++ * 110 / Math.max(1, characters.length - 1))}ms`);
    if (character === '®' && element.classList.contains('bio-product')) {
      const mark = document.createElement('sup');
      mark.textContent = character;
      glyph.append(mark);
    } else {
      glyph.textContent = character;
    }
    rolling.append(glyph);
  }
  element.setAttribute('aria-label', label);
  if (element.tagName === 'SPAN' && element.hasAttribute('aria-disabled')) element.setAttribute('role', 'link');
  element.replaceChildren(rolling);
}
