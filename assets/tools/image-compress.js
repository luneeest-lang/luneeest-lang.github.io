(function () {
  const form = document.getElementById('tool-form');
  const widget = document.getElementById('tool-widget');
  const fileInput = document.getElementById('file');
  const download = document.getElementById('download');
  const { fitSize, formatBytes } = window.ToolLogic;
  let result = null;
  let source = null;
  let run = 0;

  function fill(template, values) {
    return template.replace(/\{(\w+)\}/g, (_, key) => values[key]);
  }

  function setPreview(url) {
    widget.textContent = '';
    if (!url) return;
    const img = document.createElement('img');
    img.className = 'image-preview';
    img.alt = ToolUI.label('previewAlt');
    img.src = url;
    widget.appendChild(img);
  }

  function clearResult() {
    if (result) URL.revokeObjectURL(result.url);
    result = null;
    download.disabled = true;
    setPreview(null);
  }

  function empty() {
    clearResult();
    ToolUI.clearOutputs(form);
    ToolUI.setOutput('newSize', ToolUI.label('emptyText'));
  }

  function loadImage(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => resolve({ img, url });
      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error('not_image'));
      };
      img.src = url;
    });
  }

  async function update() {
    const current = ++run;
    ToolUI.clearErrors(form);
    const file = fileInput.files && fileInput.files[0];
    if (!file) {
      if (source) URL.revokeObjectURL(source.url);
      source = null;
      empty();
      return;
    }
    try {
      if (!source || source.file !== file) {
        if (source) URL.revokeObjectURL(source.url);
        source = null;
        const loaded = await loadImage(file);
        source = { file, ...loaded };
      }
    } catch (error) {
      if (current !== run) return;
      empty();
      ToolUI.showError(form, 'errorNotImage');
      return;
    }
    const format = document.getElementById('format').value;
    const quality = Number(document.getElementById('quality').value);
    const { width, height } = fitSize(source.img.naturalWidth, source.img.naturalHeight, Number(document.getElementById('maxSide').value));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (format === 'image/jpeg') {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, width, height);
    }
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(source.img, 0, 0, width, height);
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, format, quality));
    if (current !== run) return;
    if (!blob) {
      empty();
      ToolUI.showError(form, 'errorFailed');
      return;
    }
    clearResult();
    const ext = blob.type === 'image/webp' ? 'webp' : blob.type === 'image/png' ? 'png' : 'jpg';
    const base = file.name.replace(/\.[^.]+$/, '') || 'image';
    result = { url: URL.createObjectURL(blob), name: `${base}-small.${ext}` };
    setPreview(result.url);
    download.disabled = false;
    const saved = Math.round((1 - blob.size / file.size) * 100);
    ToolUI.setOutput('newSize', formatBytes(blob.size));
    ToolUI.setOutput('oldSize', formatBytes(file.size));
    ToolUI.setOutput('saved', saved > 0 ? fill(ToolUI.label('savedFormat'), { percent: saved }) : ToolUI.label('savedNone'));
    ToolUI.setOutput('dimensions', `${width} × ${height}`);
  }

  download.addEventListener('click', () => {
    if (!result) return;
    const link = document.createElement('a');
    link.href = result.url;
    link.download = result.name;
    document.body.appendChild(link);
    link.click();
    link.remove();
  });

  form.addEventListener('change', update);
  empty();
})();
