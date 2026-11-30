(function () {
  const form = document.getElementById('tool-form');
  const widget = document.getElementById('tool-widget');
  const { parseList, ladderGame } = window.ToolLogic;
  const SVG = 'http://www.w3.org/2000/svg';
  const COL = 100;
  const ROW = 30;
  const PAD = 12;
  let game = null;
  let timer = null;

  function el(tag, attrs, parent) {
    const node = document.createElementNS(SVG, tag);
    for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
    if (parent) parent.appendChild(node);
    return node;
  }

  function x(col) {
    return COL / 2 + col * COL;
  }

  function rowY(row) {
    return PAD + (row + 0.5) * ROW;
  }

  function pathPoints(start) {
    const points = [[x(start), 0]];
    let col = start;
    game.rungs.forEach((row, r) => {
      const y = rowY(r);
      if (row[col]) {
        points.push([x(col), y], [x(col + 1), y]);
        col += 1;
      } else if (col > 0 && row[col - 1]) {
        points.push([x(col), y], [x(col - 1), y]);
        col -= 1;
      }
    });
    points.push([x(col), PAD * 2 + game.rungs.length * ROW]);
    return points;
  }

  function labelRow(items, className, asButtons) {
    const row = document.createElement('div');
    row.className = className;
    row.style.gridTemplateColumns = `repeat(${items.length}, minmax(0, 1fr))`;
    items.forEach((text, i) => {
      const node = document.createElement(asButtons ? 'button' : 'span');
      if (asButtons) {
        node.type = 'button';
        node.dataset.player = String(i);
      }
      node.textContent = text;
      node.title = text;
      row.appendChild(node);
    });
    return row;
  }

  function draw() {
    widget.textContent = '';
    if (!game) return;
    const n = game.pairs.length;
    const height = PAD * 2 + game.rungs.length * ROW;
    widget.appendChild(labelRow(game.pairs.map((pair) => pair.name), 'ladder-names', true));
    const svg = el('svg', { viewBox: `0 0 ${n * COL} ${height}`, class: 'ladder-svg', role: 'img', 'aria-label': ToolUI.label('pickHint') });
    for (let c = 0; c < n; c += 1) el('line', { x1: x(c), y1: 0, x2: x(c), y2: height, class: 'ladder-line' }, svg);
    game.rungs.forEach((row, r) => {
      row.forEach((rung, c) => {
        if (rung) el('line', { x1: x(c), y1: rowY(r), x2: x(c + 1), y2: rowY(r), class: 'ladder-line' }, svg);
      });
    });
    el('polyline', { id: 'ladder-path', class: 'ladder-path', points: '' }, svg);
    widget.appendChild(svg);
    const prizes = new Array(n);
    game.pairs.forEach((pair) => { prizes[pair.end] = pair.result; });
    widget.appendChild(labelRow(prizes, 'ladder-prizes', false));
  }

  function showPlayer(i) {
    const pair = game.pairs[i];
    const path = document.getElementById('ladder-path');
    const points = pathPoints(i);
    path.setAttribute('points', points.map((p) => p.join(',')).join(' '));
    let length = 0;
    for (let k = 1; k < points.length; k += 1) {
      length += Math.abs(points[k][0] - points[k - 1][0]) + Math.abs(points[k][1] - points[k - 1][1]);
    }
    path.style.transition = 'none';
    path.style.strokeDasharray = String(length);
    path.style.strokeDashoffset = String(length);
    path.getBoundingClientRect();
    path.style.transition = '';
    path.style.strokeDashoffset = '0';
    widget.querySelectorAll('.ladder-names button').forEach((button, k) => button.classList.toggle('is-active', k === i));
    widget.querySelectorAll('.ladder-prizes span').forEach((span, k) => span.classList.toggle('is-active', k === pair.end));
    ToolUI.setOutput('picked', `${pair.name} → ${pair.result}`);
  }

  function revealAll() {
    if (!game) return;
    ToolUI.setOutput('all', game.pairs.map((pair) => `${pair.name} → ${pair.result}`).join('\n'));
  }

  function build() {
    ToolUI.clearErrors(form);
    ToolUI.clearOutputs(form);
    const names = parseList(document.getElementById('names').value);
    const prizes = parseList(document.getElementById('prizes').value);
    try {
      game = ladderGame(names, prizes);
    } catch (error) {
      game = null;
      draw();
      ToolUI.showError(form, error.message === 'count_mismatch' ? 'errorCount' : 'errorPlayers');
      return;
    }
    draw();
    ToolUI.setOutput('picked', ToolUI.label('pickHint'));
  }

  widget.addEventListener('click', (event) => {
    const button = event.target.closest('[data-player]');
    if (button && game) showPlayer(Number(button.dataset.player));
  });
  document.getElementById('reveal-all').addEventListener('click', revealAll);
  document.getElementById('reshuffle').addEventListener('click', build);
  form.addEventListener('input', () => {
    clearTimeout(timer);
    timer = setTimeout(build, 350);
  });
  build();
})();
