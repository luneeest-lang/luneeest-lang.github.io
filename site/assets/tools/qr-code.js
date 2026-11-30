(function () {
  const form = document.getElementById('tool-form');
  const widget = document.getElementById('tool-widget');
  const download = document.getElementById('download');
  const { qrCode, MAX_BYTES } = window.ToolLogic;
  const QUIET = 4;
  const canvas = document.createElement('canvas');
  canvas.className = 'qr-canvas';
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', ToolUI.label('qrAlt'));

  function fill(template, values) {
    return template.replace(/\{(\w+)\}/g, (_, key) => values[key]);
  }

  function update() {
    ToolUI.clearErrors(form);
    ToolUI.clearOutputs(form);
    const text = document.getElementById('text').value;
    let qr;
    try {
      qr = qrCode(text);
    } catch (error) {
      widget.textContent = '';
      download.disabled = true;
      ToolUI.showError(form, error.message === 'too_long' ? 'errorTooLong' : 'errorEmpty');
      return;
    }
    const target = Number(document.getElementById('size').value);
    const cells = qr.size + QUIET * 2;
    const scale = Math.max(1, Math.floor(target / cells));
    canvas.width = cells * scale;
    canvas.height = cells * scale;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#000000';
    qr.modules.forEach((row, y) => {
      row.forEach((dark, x) => {
        if (dark) ctx.fillRect((x + QUIET) * scale, (y + QUIET) * scale, scale, scale);
      });
    });
    if (!canvas.isConnected) widget.appendChild(canvas);
    download.disabled = false;
    ToolUI.setOutput('info', fill(ToolUI.label('infoFormat'), { version: qr.version, size: qr.size }));
    ToolUI.setOutput('bytes', fill(ToolUI.label('bytesFormat'), { bytes: qr.bytes, max: MAX_BYTES }));
  }

  download.addEventListener('click', () => {
    canvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${ToolUI.label('fileName')}.png`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }, 'image/png');
  });

  form.addEventListener('input', update);
  form.addEventListener('change', update);
  update();
})();
