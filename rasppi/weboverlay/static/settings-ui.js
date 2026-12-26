/* Presentation only: no fetch, persistence, commands or control enablement here. */
(() => {
  'use strict';
  const doc = document;
  let opened = null, serial = 0;
  const resize = typeof ResizeObserver === 'function'
    ? new ResizeObserver(position) : null;
  function position() {
    if (!opened?.isConnected) return;
    const tip = opened.querySelector('.setting-tip'), size = tip.getBoundingClientRect();
    const revoke = opened.closest('.esp32-revoke');
    if (revoke) {
      revoke.style.paddingBottom = size.height + 'px';
      return;
    }
    const row = opened.parentElement.getBoundingClientRect();
    tip.style.left = Math.min(0, window.innerWidth - 16 - size.width - row.left) + 'px';
    const dock = doc.querySelector('.sidebar nav');
    const bottom = dock && getComputedStyle(dock).position === 'fixed' ? dock.getBoundingClientRect().top : window.innerHeight;
    opened.toggleAttribute('data-below', row.top < size.height + 8 && bottom - row.bottom > row.top);
  }
  function close() {
    resize?.disconnect();
    if (opened) { opened.open = false; opened.closest('.esp32-revoke')?.style.removeProperty('padding-bottom'); }
    opened = null;
  }
  function show(help) {
    if (opened !== help) { close(); opened = help; }
    help.open = true;
    // Only the UID row borders the independent enrollment actions above it.
    // Reflowing every focused field moves form buttons between down and up.
    position();
    resize?.observe(help.querySelector('.setting-tip'));
  }
  window.addEventListener('resize', position);
  window.addEventListener('scroll', position, { passive: true });
  function reveal(input) {
    requestAnimationFrame(() => {
      if (doc.activeElement !== input) return;
      const row = input.closest('.setting-field, .esp32-revoke') || input;
      row.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    });
  }
  function helpFor(title, text, input) {
    const help = doc.createElement('details'), trigger = doc.createElement('summary'), tip = doc.createElement('span');
    // Unlike a meter endpoint, the reader's URL is a base origin, not a path.
    if (input?.id === 'env-key-WALLBOX_AUTOMATION_WEB_URL') {
      input.placeholder = 'z. B. http://weboverlay:8080';
      text += ' Nur die interne Website-Origin ohne Pfad eintragen.';
    }
    help.className = 'setting-help'; trigger.textContent = 'i'; trigger.setAttribute('aria-label', 'Info: ' + title);
    trigger.tabIndex = -1; trigger.setAttribute('aria-hidden', 'true');
    tip.className = 'setting-tip'; tip.id = 'setting-help-' + (++serial); tip.textContent = text; tip.setAttribute('role', 'tooltip');
    if (input) input.setAttribute('aria-describedby', [input.getAttribute('aria-describedby'), tip.id].filter(Boolean).join(' '));
    help.append(trigger, tip);
    trigger.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') show(help); });
    trigger.addEventListener('pointerleave', () => { if (opened === help) close(); });
    trigger.addEventListener('click', e => { e.preventDefault(); close(); });
    if (input) {
      input.addEventListener('focus', () => reveal(input));
      input.addEventListener('input', () => {
        // Reveal the validated inline message without opening help from the field itself.
        requestAnimationFrame(() => reveal(input));
      });
    }
    return help;
  }
  doc.addEventListener('keydown', e => { if (e.key === 'Escape' && opened) { close(); e.preventDefault(); } });
  doc.addEventListener('pointerdown', e => { if (opened && !opened.contains(e.target)) close(); });
  // Enter in a data field should not implicitly POST the entire draft.
  doc.addEventListener('keydown', e => {
    if (e.key === 'Enter' && e.target.matches('#charging-form input,#env-form input')) e.preventDefault();
  });
  window.EvseSettingsUI = { helpFor };
  for (const slot of doc.querySelectorAll('[data-setting-info]')) {
    const input = doc.getElementById(slot.dataset.settingInfo);
    slot.append(helpFor(slot.dataset.title, slot.dataset.help, input));
  }
  const uid = doc.getElementById('esp32-uid'), error = doc.getElementById('uid-format-error');
  if (uid && error) {
    const feedback = () => {
      const invalid = uid.value !== '' && !uid.validity.valid;
      uid.setAttribute('aria-invalid', String(invalid)); error.hidden = !invalid;
    };
    uid.addEventListener('input', feedback);
    const clearUid = () => {
      uid.value = '';
      // Also update the independent ESP32 client's revoke enablement.
      uid.dispatchEvent(new Event('input', { bubbles: true }));
    };
    window.addEventListener('pagehide', clearUid);
    doc.addEventListener('visibilitychange', () => { if (doc.hidden) clearUid(); });
  }
})();
