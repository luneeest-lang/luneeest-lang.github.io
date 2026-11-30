// Home search and category filter. Every card stays visible without JavaScript.
(function () {
  const input = document.getElementById('tool-search');
  if (!input) return;
  const buttons = [...document.querySelectorAll('.filter[data-filter]')];
  const popular = document.querySelector('.popular');
  const sections = [...document.querySelectorAll('.home .category')];
  const empty = document.getElementById('search-empty');
  let filter = 'all';

  function update() {
    const words = input.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    let shown = 0;
    for (const section of sections) {
      let visible = 0;
      for (const card of section.querySelectorAll('.tool-card[data-search]')) {
        const groupOk = filter === 'all' || card.dataset.group === filter;
        const textOk = words.every((word) => card.dataset.search.includes(word));
        card.hidden = !(groupOk && textOk);
        if (!card.hidden) visible += 1;
      }
      section.hidden = visible === 0;
      shown += visible;
    }
    // The popular row repeats cards from the groups, so hide it while narrowing down.
    popular.hidden = words.length > 0 || filter !== 'all';
    empty.hidden = shown > 0;
  }

  for (const button of buttons) {
    button.addEventListener('click', () => {
      filter = button.dataset.filter;
      for (const other of buttons) other.setAttribute('aria-pressed', String(other === button));
      update();
    });
  }
  input.addEventListener('input', update);
})();
