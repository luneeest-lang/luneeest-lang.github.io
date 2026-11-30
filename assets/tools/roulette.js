(function () {
  const form = document.getElementById('tool-form');
  const widget = document.getElementById('tool-widget');
  const spinButton = document.getElementById('spin');
  const { parseList, pickRandom } = window.ToolLogic;
  const SVG = 'http://www.w3.org/2000/svg';
  const COLORS = ['#2563eb', '#60a5fa', '#1e40af', '#93c5fd', '#3b82f6', '#bfdbfe'];
  const R = 150;
  let items = [];
  let rotation = 0;
  let wheel = null;
  let pending = null;
  let timer = null;

  function el(tag, attrs, parent) {
    const node = document.createElementNS(SVG, tag);
    for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
    if (parent) parent.appendChild(node);
    return node;
  }

  function point(angle, radius) {
    const rad = ((angle - 90) * Math.PI) / 180;
    return [R + radius * Math.cos(rad), R + radius * Math.sin(rad)];
  }

  function shorten(text, max) {
    return [...text].length > max ? `${[...text].slice(0, max - 1).join('')}…` : text;
  }

  function draw() {
    widget.textContent = '';
    if (items.length < 2) return;
    const wrap = document.createElement('div');
    wrap.className = 'wheel-wrap';
    const pointer = document.createElement('span');
    pointer.className = 'wheel-pointer';
    wrap.appendChild(pointer);
    const svg = el('svg', { viewBox: `0 0 ${R * 2} ${R * 2}`, class: 'wheel-svg', 'aria-hidden': 'true' });
    wheel = el('g', { class: 'wheel-rotor' }, svg);
    const seg = 360 / items.length;
    const fontSize = items.length > 16 ? 9 : items.length > 10 ? 11 : 13;
    const maxChars = items.length > 16 ? 6 : 9;
    items.forEach((item, i) => {
      const [x1, y1] = point(i * seg, R);
      const [x2, y2] = point((i + 1) * seg, R);
      // The last slice must not share a color with the first one next to it.
      let shade = i % COLORS.length;
      if (i === items.length - 1 && shade === 0) shade = 2;
      const color = COLORS[shade];
      el('path', { d: `M${R},${R} L${x1},${y1} A${R},${R} 0 ${seg > 180 ? 1 : 0} 1 ${x2},${y2} Z`, fill: color, stroke: '#fff', 'stroke-width': 2 }, wheel);
      const mid = i * seg + seg / 2;
      const [tx, ty] = point(mid, R * 0.6);
      const text = el('text', {
        x: tx,
        y: ty,
        fill: ['#93c5fd', '#bfdbfe', '#60a5fa'].includes(color) ? '#0f172a' : '#fff',
        'font-size': fontSize,
        'font-weight': 700,
        'text-anchor': 'middle',
        'dominant-baseline': 'middle',
        transform: `rotate(${mid - 90} ${tx} ${ty})`,
      }, wheel);
      text.textContent = shorten(item, maxChars);
    });
    el('circle', { cx: R, cy: R, r: 16, fill: '#fff', stroke: '#2563eb', 'stroke-width': 4 }, svg);
    wheel.style.transform = `rotate(${rotation}deg)`;
    wheel.addEventListener('transitionend', finish);
    wrap.appendChild(svg);
    widget.appendChild(wrap);
  }

  function validate() {
    ToolUI.clearErrors(form);
    items = parseList(document.getElementById('items').value);
    if (items.length < 2 || items.length > 30) {
      ToolUI.showError(form, 'errorItems');
      return null;
    }
    const count = ToolUI.num('count');
    if (!Number.isInteger(count) || count < 1 || count > items.length) {
      ToolUI.showError(form, 'errorCount');
      return null;
    }
    return count;
  }

  function reset() {
    ToolUI.clearOutputs(form);
    validate();
    draw();
    ToolUI.setOutput('winner', ToolUI.label('readyText'));
  }

  function finish() {
    if (!pending) return;
    const picks = pending;
    pending = null;
    spinButton.disabled = false;
    ToolUI.setOutput('winner', items[picks[0]]);
    ToolUI.setOutput('picks', picks.map((index, k) => `${k + 1}. ${items[index]}`).join('\n'));
  }

  function spin() {
    const count = validate();
    if (count === null || pending) return;
    const indexes = items.map((_, i) => i);
    const picks = pickRandom(indexes, count);
    const seg = 360 / items.length;
    const jitter = (Math.random() - 0.5) * seg * 0.6;
    const target = (360 - ((picks[0] + 0.5) * seg + jitter) % 360) % 360;
    const current = ((rotation % 360) + 360) % 360;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    rotation += (reduce ? 0 : 360 * 5) + ((target - current + 360) % 360);
    pending = picks;
    spinButton.disabled = true;
    ToolUI.setOutput('winner', '…');
    ToolUI.setOutput('picks', '');
    wheel.style.transform = `rotate(${rotation}deg)`;
    if (reduce) setTimeout(finish, 50);
  }

  spinButton.addEventListener('click', spin);
  form.addEventListener('input', () => {
    clearTimeout(timer);
    timer = setTimeout(reset, 300);
  });
  reset();
})();
