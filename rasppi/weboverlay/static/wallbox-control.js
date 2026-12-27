(function () {
  'use strict';
  const ENDPOINT = '/api/wallbox-control';
  const GET_TIMEOUT_MS = 12000, POST_TIMEOUT_MS = 15000, REFRESH_MS = 15000;
  const integer = value => Number.isSafeInteger(value) && value >= 0;
  const nullableInteger = value => value === null || integer(value);
  const ampFormat = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 3 });
  const amp = value => integer(value) ? `${ampFormat.format(value / 1000)} A` : 'Unbekannt';
  const measuredAmp = value => typeof value === 'number' && Number.isFinite(value) && value >= 0 ? amp(Math.round(value * 1000)) : 'Unbekannt';
  function bounds(inspection) {
    if (!inspection || !integer(inspection.hardware_max_ma) || inspection.hardware_max_ma < 6000 || inspection.hardware_max_ma > 32000 ||
        !integer(inspection.installation_max_ma) || inspection.installation_max_ma < 6000 || inspection.installation_max_ma > 32000 ||
        inspection.minimum_ma !== 6000 || inspection.software_max_ma !== 32000) return null;
    const maximum = Math.min(inspection.hardware_max_ma, inspection.installation_max_ma, 32000);
    if (inspection.effective_max_ma !== maximum) return null;
    return { min: 6, max: Math.floor(maximum / 1000), effective_ma: maximum };
  }
  function configuredDraft(config, limits) {
    const value = config?.manual?.current_ma;
    if (!Number.isSafeInteger(value) || value < 6000 || value > 32000 || !limits) return null;
    // The control has whole-amp steps; never round above the saved template.
    return Math.max(limits.min, Math.min(limits.max, Math.floor(value / 1000)));
  }
  function draftAmps(value, limits) {
    return limits && Number.isInteger(value) && value >= limits.min && value <= limits.max ? value : null;
  }
  function draftBounds(inspection) {
    const approved = bounds(inspection);
    if (approved) return { min: approved.min, max: approved.max };
    const hardware = inspection?.hardware_max_ma;
    // Local editing range only, NEVER permission to publish. The command path
    // still requires bounds() with a valid explicit installation maximum.
    return { min: 6, max: Math.floor(integer(hardware) && hardware >= 6000 && hardware <= 32000 ? hardware / 1000 : 32) };
  }
  function limitReason(inspection) {
    if (!inspection) return 'Stromgrenzen noch nicht geprüft.';
    if (inspection.installation_max_ma === null) return 'Installationsmaximum fehlt.';
    if (!integer(inspection.installation_max_ma) || inspection.installation_max_ma < 6000 || inspection.installation_max_ma > 32000)
      return 'Installationsmaximum ungültig.';
    if (inspection.hardware_max_ma === null) return 'Wallboxmaximum unbekannt.';
    if (!integer(inspection.hardware_max_ma) || inspection.hardware_max_ma < 6000 || inspection.hardware_max_ma > 32000)
      return 'Wallboxmaximum ungültig.';
    return bounds(inspection) ? '' : 'Stromgrenzen nicht bestätigt.';
  }
  function commandBody(operation, draft, limits) {
    if (operation === 'stop') return { operation, current_ma: 0 };
    if (!['start', 'set_current'].includes(operation) || draftAmps(draft, limits) === null) return null;
    return { operation, current_ma: draft * 1000 };
  }
  function parseResponse(body) {
    if (!body || !['ok', 'unavailable', 'outcome_unknown', 'invalid_request', 'invalid', 'forbidden', 'rejected', 'disabled', 'busy'].includes(body.status) ||
        !(body.csrf === null || (typeof body.csrf === 'string' && body.csrf.length > 0 && body.csrf.length <= 1024)) ||
        typeof body.command_sent !== 'boolean' || !Object.hasOwn(body, 'inspection') || !Object.hasOwn(body, 'command')) throw new Error('invalid_response');
    for (const item of [body.inspection, body.command]) {
      if (item === null) continue;
      if (!item || item.schema_version !== 1 || typeof item.status !== 'string' ||
          !['hardware_max_ma', 'installation_max_ma', 'effective_max_ma', 'firmware_raw'].every(key => nullableInteger(item[key]))) throw new Error('invalid_result');
      for (const step of [item.write, item.preparation]) {
        if (step === null) continue;
        if (!step || typeof step.status !== 'string' || typeof step.attempted !== 'boolean' || typeof step.acknowledged !== 'boolean') throw new Error('invalid_step');
      }
    }
    return body;
  }
  function stepText(step) {
    if (!step) return 'Nicht gesendet';
    if (step.status === 'acknowledged' && step.acknowledged === true) return 'Protokoll-ACK erhalten (keine Ladebestätigung)';
    if (step.status === 'outcome_unknown' || (step.attempted && !step.acknowledged && step.status !== 'rejected_by_device')) return 'Ausgang unbekannt – nicht automatisch wiederholt';
    if (step.status === 'rejected_by_device') return 'Vom Gerät abgelehnt';
    return step.attempted ? 'Keine bestätigte Ausführung' : 'Nicht gesendet / technisch abgelehnt';
  }
  function resultText(body, request, httpStatus) {
    if (body.status === 'outcome_unknown') return 'Ausgang unbekannt – nicht automatisch wiederholt. Livewerte prüfen; Browserabbruch ist kein Hardware-Storno.';
    if (!body.command_sent && httpStatus === 403 && body.status === 'forbidden')
      return 'Kein Schreibauftrag versendet. Zugriff gesperrt (403). Webadresse und Sitzung prüfen.';
    if (!body.command_sent && httpStatus === 503 && body.status === 'unavailable')
      return 'Kein Schreibauftrag versendet. Bedienverbindung nicht verfügbar (503).';
    if (!body.command_sent) return 'Kein Schreibauftrag versendet. Verbindung und technische Voraussetzungen prüfen.';
    const c = body.command;
    if (!c) return 'Auftrag versendet, Ergebnis unbekannt – nicht automatisch wiederholt.';
    if (request && request.operation !== c.operation) return 'Ausgang unbekannt – nicht automatisch wiederholt.';
    const parts = [];
    if (c.operation !== 'stop') {
      const step = c.operation === 'start' ? c.preparation : c.write;
      const label = c.operation === 'start' ? 'Stromvorbereitung' : 'Stromvorgabe';
      const ack = step?.status === 'acknowledged' && step.acknowledged;
      parts.push(`${label}: ${ack ? 'Protokoll-ACK' : stepText(step)}.`);
      if (request) parts.push(`Angefordert: ${amp(request.current_ma)}.`);
      if (ack) {
        const limit = step.effective_current_ma;
        if (!integer(limit)) parts.push('Limit nicht zurückgelesen.');
        else {
          parts.push(`Limit zurückgelesen: ${amp(limit)}.`);
          if (limit > request?.current_ma || step.reason === 'effective_limit_above_request')
            parts.push('Achtung: Limit über Vorgabe!');
        }
      }
    }
    if (c.operation === 'start' || c.operation === 'stop') {
      const label = c.operation === 'start' ? 'Start' : 'Stop';
      const step = c.write;
      if (step?.status === 'acknowledged' && step.acknowledged) {
        const observed = step.charging_observed;
        parts.push(`${label}: Protokoll-ACK. Laden bei Rücklesung: ${observed === true ? 'Ja' : observed === false ? 'Nein' : 'unbekannt'}.`);
      } else {
        parts.push(`${label}: ${stepText(step)}.`);
        // A second check immediately before Start can invalidate a good preparation.
        if (step?.reason === 'effective_limit_above_request')
          parts.push(`Achtung: Limit vor Start über Vorgabe (${amp(step.effective_current_ma)})!`);
      }
    }
    return parts.join(' ');
  }
  const api = { bounds, draftBounds, limitReason, configuredDraft, draftAmps, commandBody, parseResponse, stepText, resultText, measuredAmp, GET_TIMEOUT_MS, POST_TIMEOUT_MS, REFRESH_MS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof document === 'undefined') return;
  const root = document.getElementById('wallbox-control');
  if (!root) return;
  const get = id => document.getElementById(`control-${id}`);
  function emphasizeUncertainty(unknown) {
    root.toggleAttribute('data-uncertain', unknown);
    if (unknown) get('stop').after(get('result'));
  }
  const text = (id, value) => {
    const el = get(id);
    if (el && el.textContent !== value) el.textContent = value;
    if (el && id === 'result') el.hidden = !value;
  };
  const disabled = (id, value) => { const el = get(id); if (el.disabled !== value) el.disabled = value; };
  let inspection = null, csrf = null, ready = false, draft = null, busy = false;
  let mode = 'manual', reportedBusy = null, draftEdited = false, configuredCurrentMa = null;
  let activationPending = false;
  const manualAllowed = () => mode === 'manual' && !activationPending;
  let activeGet = null, activePost = null, timer = null, generation = 0, suspended = document.hidden;
  function render() {
    const limits = bounds(inspection), usable = ready && !!csrf && !busy && !document.hidden && !suspended;
    const editing = draftBounds(inspection);
    const range = get('current');
    if (draftAmps(draft, editing) === null) draft = editing.min;
    if (range.max !== String(editing.max)) range.max = String(editing.max);
    if (range.value !== String(draft)) range.value = String(draft);
    const fill = `${editing.max > editing.min ? (draft - editing.min) / (editing.max - editing.min) * 100 : 0}%`;
    if (range.style.getPropertyValue('--control-fill') !== fill) range.style.setProperty('--control-fill', fill);
    disabled('current', busy || document.hidden || suspended || editing.max === editing.min);
    if (get('minus')) disabled('minus', range.disabled || draft <= editing.min);
    if (get('plus')) disabled('plus', range.disabled || draft >= editing.max);
    disabled('apply', !usable || !limits || !manualAllowed());
    disabled('start', !usable || !limits || !manualAllowed());
    if (reportedBusy !== busy) {
      reportedBusy = busy;
      window.dispatchEvent(new CustomEvent('evse:wallbox-busy', { detail: { busy } }));
    }
    // A configured installation maximum is intentionally NOT a Stop condition.
    disabled('stop', !usable);
    if (get('stop-inline')) disabled('stop-inline', !usable);
    text('draft', `${draft} A`);
    const disconnected = !ready || !csrf;
    const blocked = busy ? 'Auftrag läuft.' : document.hidden || suspended ? 'Bedienung pausiert.' :
      activationPending ? 'Moduswahl wird geprüft.' :
      disconnected ? '' : mode !== 'manual' ? 'Nur im Modus Manuell.' :
      limits ? '' : limitReason(inspection);
    // The status already gives the specific connection failure.
    const statusOnly = disconnected && !blocked;
    get('hint').hidden = statusOnly;
    text('hint', statusOnly ? '' : blocked || (limits?.max === 6 ? 'Nur 6 A zulässig – nicht verstellbar.' : `6–${limits.max} A`));
    const description = statusOnly ? 'control-status' : 'control-hint';
    for (const el of [range, get('apply'), get('start')]) {
      if (el.getAttribute('aria-describedby') !== description) el.setAttribute('aria-describedby', description);
    }
    for (const id of ['apply', 'start']) {
      const button = get(id);
      if (button.title !== blocked) button.title = blocked;
    }
  }
  function inspectionFailure(result) {
    // Display only known protocol meanings, never raw reader or transport text.
    switch (result?.reason) {
      case 'busy':
      case 'queue_full':
      case 'lease_capacity': return 'Reader ausgelastet.';
      case 'reader_unavailable': return 'Reader nicht verfügbar.';
      case 'modbus_unavailable':
      case 'serial_unavailable': return 'Keine Verbindung zur Wallbox.';
      case 'inspection_read_failed': return 'Wallbox konnte nicht ausgelesen werden.';
      case 'deadline_elapsed': return 'Bedienprüfung abgelaufen.';
      case 'session_changed':
      case 'invalid_session': return 'Bedienverbindung gewechselt.';
      default: return 'Bedienverbindung nicht verfügbar.';
    }
  }
  function accept(body, started = null) {
    inspection = body.inspection;
    if (!draftEdited && configuredCurrentMa !== null) {
      const configured = configuredDraft({ manual: { current_ma: configuredCurrentMa } }, draftBounds(inspection));
      if (configured !== null) draft = configured;
    }
    csrf = body.csrf;
    ready = body.status === 'ok' && inspection?.status === 'ok';
    text('status', !ready ? inspectionFailure(inspection) : !csrf ? 'Bediensitzung fehlt.' :
      'Bedienverbindung geprüft.');
    window.dispatchEvent(new CustomEvent('evse:automation-observation', { detail: {
      automation: body.command?.automation ?? body.inspection?.automation ?? null,
      started: ready && !body.command_sent ? started : null,
      limitIssue: !inspection || bounds(inspection) ? null :
        (integer(inspection.installation_max_ma) && inspection.installation_max_ma >= 6000 && inspection.installation_max_ma <= 32000 ? 'hardware' : 'installation')
    } }));
  }
  async function inspect() {
    if (document.hidden || suspended || busy || activeGet) return;
    clearTimeout(timer);
    const controller = new AbortController(), token = generation;
    activeGet = controller;
    const started = { wall: Date.now(), mono: performance.now() };
    const timeout = setTimeout(() => controller.abort(), GET_TIMEOUT_MS);
    let failure = 'Bedienprüfung fehlgeschlagen.';
    try {
      const headers = root.dataset.decisionFormat === '1' ? { 'X-EVSE-Decision': '1' } : {};
      const response = await fetch(ENDPOINT, { method: 'GET', headers, credentials: 'same-origin', cache: 'no-store', signal: controller.signal });
      const body = parseResponse(await response.json());
      if (token !== generation || controller.signal.aborted) return;
      if (!response.ok) {
        if (response.status === 403 && body.status === 'forbidden')
          failure = 'Zugriff gesperrt (403). Webadresse prüfen.'
        else if (response.status === 503 && body.status === 'unavailable')
          failure = 'Bedienverbindung nicht verfügbar (503).';
        throw new Error('http');
      }
      accept(body, started);
    } catch (_) {
      if (token === generation) {
        ready = false; csrf = null; text('status', failure);
        window.dispatchEvent(new CustomEvent('evse:automation-observation', { detail: { automation: null } }));
      }
    } finally {
      clearTimeout(timeout);
      if (activeGet === controller) activeGet = null;
      render();
      if (token === generation && !document.hidden && !suspended && !busy) timer = setTimeout(inspect, REFRESH_MS);
    }
  }
  async function send(operation) {
    if (busy || document.hidden || suspended || !ready || !csrf) return;
    if (operation !== 'stop' && !manualAllowed()) return;
    const payload = commandBody(operation, draft, bounds(inspection));
    if (!payload) return;
    // Older HTML puts the hint after the editor. Resolve and move the one
    // feedback region before acquiring busy, so layout cannot latch out Stop.
    const hint = get('hint');
    const anchor = operation === 'stop' ? get('stop') : hint.closest('.control-editor') || hint;
    anchor.after(get('result'));
    emphasizeUncertainty(false);
    busy = true;
    clearTimeout(timer);
    generation++;
    if (activeGet) activeGet.abort();
    const controller = new AbortController();
    activePost = controller;
    const token = generation;
    text('result', 'Auftrag wird angefragt. Ein Browserabbruch storniert keinen Hardwareauftrag.');
    render();
    const timeout = setTimeout(() => controller.abort(), POST_TIMEOUT_MS);
    try {
      const response = await fetch(ENDPOINT, { method: 'POST', credentials: 'same-origin', cache: 'no-store',
        headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrf }, body: JSON.stringify(payload), signal: controller.signal });
      const body = parseResponse(await response.json());
      if (token !== generation || controller.signal.aborted) return;
      accept(body);
      emphasizeUncertainty(body.status === 'outcome_unknown' ||
        (body.command_sent && body.command?.operation !== operation) ||
        [body.command, body.command?.write, body.command?.preparation].some(step => step?.status === 'outcome_unknown'));
      text('result', resultText(body, payload, response.status));

    } catch (_) {
      if (token === generation) {
        emphasizeUncertainty(true);
        text('result', 'Ausgang unbekannt – nicht automatisch wiederholt. Livewerte prüfen; Browserabbruch ist kein Hardware-Storno.');
      }
    } finally {
      clearTimeout(timeout);
      if (activePost === controller) activePost = null;
      busy = false; ready = false; csrf = null;
      if (!document.hidden && !suspended) text('status', 'Bedienverbindung wird neu geprüft.');
      render();
      if (!document.hidden && !suspended) void inspect();
    }
  }
  function editDraft(value) {
    if (draftAmps(value, draftBounds(inspection)) !== null) { draftEdited = true; draft = value; render(); }
  }
  get('current').addEventListener('input', event => editDraft(Number(event.target.value)));
  for (const [id, delta] of [['minus', -1], ['plus', 1]]) get(id)?.addEventListener('click', () => {
    if (!get(id).disabled && !get('current').disabled) editDraft(draft + delta);
  });
  window.addEventListener('evse:automation-mode', event => {
    if (!['manual', 'pv', 'custom'].includes(event.detail?.mode)) return;
    const changed = mode !== event.detail.mode;
    mode = event.detail.mode;
    // Generic pending also covers passive mode reads, which must not block manual control.
    activationPending = event.detail.activating === true;
    if (changed)
    window.dispatchEvent(new CustomEvent('evse:manual-mode', { detail: { manual: mode === 'manual' } }));
    render();
  });
  window.addEventListener('evse:refresh-control', () => { if (!busy && !activeGet) void inspect(); });
  // Both Stop targets share the same admission, in-flight lock and result.
  for (const [id, op] of [['apply', 'set_current'], ['start', 'start'], ['stop', 'stop'], ['stop-inline', 'stop']])
    get(id)?.addEventListener('click', () => { void send(op); });
  // Cached scripts without the second handler must not show a dead button.
  if (get('stop-inline')) get('stop-inline').hidden = false;
  function reset(hiding = false) {
    suspended = hiding || document.hidden;
    generation++; clearTimeout(timer); ready = false; csrf = null;
    text('status', suspended ? 'Bedienprüfung pausiert.' : 'Bedienverbindung wird neu geprüft.');
    if (activeGet) { activeGet.abort(); activeGet = null; }
    if (activePost) {
      activePost.abort();
      emphasizeUncertainty(true);
      text('result', 'Ausgang unbekannt – nicht automatisch wiederholt. Browserabbruch ist kein Hardware-Storno.');
    }
    render();
    if (!document.hidden && !suspended && !busy) void inspect();
  }
  document.addEventListener('visibilitychange', () => reset(document.hidden));
  window.addEventListener('pagehide', () => reset(true));
  window.addEventListener('pageshow', event => { if (event.persisted) reset(); });
  async function loadManualDraft() {
    const controller = new AbortController();
    const deadline = setTimeout(() => controller.abort(), GET_TIMEOUT_MS);
    try {
      const response = await fetch('/api/charging-settings', { method: 'GET', credentials: 'same-origin', cache: 'no-store', signal: controller.signal });
      if (!response.ok) return;
      const body = await response.json();
      const value = body?.config?.manual?.current_ma;
      if (controller.signal.aborted || body?.schema_version !== 1 || body.status !== 'ok' ||
          configuredDraft(body.config, draftBounds(inspection)) === null || draftEdited) return;
      configuredCurrentMa = value;
      const configured = configuredDraft(body.config, draftBounds(inspection));
      if (configured !== null) { draft = configured; render(); }
    } catch (_) { /* Settings are optional for a local draft; never block control inspection. */ }
    finally { clearTimeout(deadline); }
  }
  render(); void inspect(); void loadManualDraft();
})();
