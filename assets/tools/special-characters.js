(function () {
  const collected = document.getElementById('collected');

  function copy(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text).catch(() => {});
    return Promise.resolve();
  }

  document.getElementById('tool-form').addEventListener('click', (event) => {
    const button = event.target.closest('[data-char]');
    if (!button) return;
    const char = button.dataset.char;
    collected.textContent += char;
    copy(char).then(() => {
      button.classList.add('is-copied');
      button.setAttribute('data-toast', ToolUI.label('copiedToast'));
      setTimeout(() => button.classList.remove('is-copied'), 900);
    });
  });

  document.getElementById('clear').addEventListener('click', () => {
    collected.textContent = '';
  });
})();
