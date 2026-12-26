(function () {
  'use strict';

  const vienna = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Vienna', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
  });
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const range = (n, low, high) => Number.isInteger(n) && n >= low && n <= high;
  const validCap = n => range(n, 6000, 32000);
  const validTime = t => typeof t === 'string' && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(t);
  const feedback = (mode, profile) => mode === 'pv' || profile?.pv_enabled === true;

  function scheduleContains(profile, utc) {
    if (!Number.isFinite(utc) || utc < 0 || utc > 4102444800) return false;
    const local = Object.fromEntries(vienna.formatToParts(utc * 1000).map(p => [p.type, p.value]));
    const day = days.indexOf(local.weekday) + 1, time = local.hour + ':' + local.minute;
    const today = profile.weekdays.includes(day), yesterday = profile.weekdays.includes(day === 1 ? 7 : day - 1);
    return profile.windows.some(({ from, to }) => from < to ? today && time >= from && time < to
      : from > to && ((today && time >= from) || (yesterday && time < to)));
  }

  function configurationError(input) {
    const { config, mode } = input, p = config?.[mode], site = config?.installation;
    if (!p || !['pv', 'custom'].includes(mode) || config.timezone !== 'Europe/Vienna')
      return 'Profilentwurf nicht verfügbar. Markierte Eingaben prüfen.';
    if (!range(site?.phases, 1, 3)) return 'Ladephasen im Entwurf festlegen.';
    if (mode === 'custom') {
      if (typeof p.pv_enabled !== 'boolean' || typeof p.use_schedule !== 'boolean')
        return 'PV-Grenze und Zeitfenster jeweils mit Ja oder Nein festlegen.';
      if (p.use_schedule && (!['manual', 'pause'].includes(p.outside_window) || !Array.isArray(p.weekdays) ||
          !range(p.weekdays.length, 1, 7) || !p.weekdays.every(day => range(day, 1, 7)) ||
          !Array.isArray(p.windows) || !range(p.windows.length, 1, 16) ||
          !p.windows.every(w => validTime(w?.from) && validTime(w.to) && w.from !== w.to)))
        return 'Wochentage, Zeitfenster und Verhalten außerhalb festlegen.';
    }
    if (feedback(mode, p) && typeof site.meter_includes_wallbox !== 'boolean')
      return 'Im Entwurf festlegen, ob der Hauszähler die Wallbox erfasst.';
    if ((feedback(mode, p) || p.max_import_w != null) && !range(p.max_import_w, 0, 100000))
      return 'Erlaubten Netzbezug im Profil festlegen (auch 0 W möglich).';
    if (!validCap(p.max_current_ma)) return 'Maximalen Ladestrom im Profil festlegen.';
    if (![p.adjust_seconds, p.pause_seconds, p.resume_seconds].every(s => range(s, 0, 3600)))
      return 'Alle drei Wartezeiten im Profil festlegen (auch 0 s möglich).';
    if (!validCap(input.installation_max_ma)) return 'Installationsgrenze für die Vorschau eingeben (6–32 A).';
    return null;
  }

  function coherent(previous, { now, utc }) {
    return Number.isFinite(now) && now >= 0 && Number.isFinite(utc) && utc >= 0 && utc <= 4102444800 &&
      (!previous || (now >= previous.now && utc >= previous.utc &&
        Math.abs((utc - previous.utc) - (now - previous.now)) <= 2));
  }

  // Read-only counterpart of the decision portion of automation::Engine::step.
  // One instance per experiment, with an initially idle, ready vehicle. An
  // operation is a label for parity tests, never a ticket or a queued action.
  function createPreview() {
    let previous = null, frozen = false, current = 0, candidate = null, since = 0;
    function step(input) {
      const { config, mode, now, utc, installation_max_ma, hardware_max_ma, voltage_v, power_w, active_power_w } = input;
      const result = { status: null, operation: null, reason: '', target_ma: null, budget_w: null,
        remaining_seconds: null, current_ma: null, power_w: null };
      function suspend(status, reason) {
        candidate = null;
        if (status !== 'manual_handling') current = 0;
        return { ...result, status, reason };
      }
      if (frozen || !coherent(previous, input)) {
        frozen = true;
        return suspend('frozen', 'Zeitfehler. Vorschau erneut wählen.');
      }
      previous = { now, utc };
      const problem = configurationError(input);
      if (problem) return suspend('invalid_configuration', problem);
      const p = config[mode], { phases, meter_includes_wallbox } = config.installation;
      const outside = mode === 'custom' && p.use_schedule && !scheduleContains(p, utc);
      if (outside && p.outside_window === 'manual')
        return suspend('manual_handling', 'Außerhalb des Zeitfensters: manuelle Bedienung, kein automatisches Ziel.');
      if (!validCap(hardware_max_ma)) return suspend('source_unavailable', 'Gerätegrenze für die Vorschau eingeben (6–32 A).');
      const voltages = Array.isArray(voltage_v) ? voltage_v.filter(v => Number.isFinite(v) && v >= 150 && v <= 300) : [];
      const volts = voltages.length >= phases ? Math.max(...voltages) : null;
      const perAmp = volts === null ? null : phases * volts;
      const caps = { Profil: p.max_current_ma, Installation: installation_max_ma, Gerät: hardware_max_ma, Software: 32000 };
      const cap = Math.min(...Object.values(caps));
      const wholeCap = Math.floor(cap / 1000) * 1000;
      let target = wholeCap;
      if (feedback(mode, p)) {
        if (!perAmp) return suspend('source_unavailable', 'Zu wenige gültige Phasenspannungen (150–300 V).');
        if (!Number.isFinite(power_w)) return suspend('source_unavailable', 'Netzleistung fehlt.');
        if (meter_includes_wallbox && (!Number.isFinite(active_power_w) || active_power_w < 0))
          return suspend('source_unavailable', 'Mitgemessene Wallboxleistung fehlt oder ist ungültig.');
        const credit = meter_includes_wallbox ? active_power_w : 0;
        const budget = p.max_import_w - power_w + credit;
        if (!Number.isFinite(budget)) return suspend('source_unavailable', 'Ungültiges Leistungsbudget.');
        const amps = Math.floor(budget / perAmp);
        target = amps < 6 ? 0 : Math.min(target, amps * 1000);
        Object.assign(result, { budget_w: budget, credit_w: credit, grid_w: power_w, max_import_w: p.max_import_w });
      }
      if (outside) target = 0;
      Object.assign(result, { target_ma: target, phases, volts, cap_ma: cap,
        limited_by: Object.keys(caps).filter(key => caps[key] === cap),
        power_w: perAmp === null ? null : perAmp * (target / 1000) });
      if (!target) result.reason = outside ? 'Außerhalb des Zeitfensters.' : 'Budget reicht nicht für 6 A.';
      else if (target < wholeCap) result.reason = 'Das Leistungsbudget begrenzt den Zielstrom.';
      else result.reason = 'Die niedrigste Stromgrenze bestimmt das Ziel.';
      if (target === current) {
        candidate = null;
        result.status = target ? 'charging' : 'pausing';
      } else {
        if (candidate !== target) { candidate = target; since = now; }
        const delay = !target ? p.pause_seconds : !current ? p.resume_seconds : p.adjust_seconds;
        result.status = !target ? 'pausing' : !current ? 'resuming' : 'adjusting';
        if (now - since < delay) result.remaining_seconds = Math.ceil(delay - (now - since));
        else {
          result.operation = !target ? 'stop' : !current ? 'start' : 'set_current';
          current = target;
          candidate = null;
        }
      }
      result.current_ma = current;
      return result;
    }
    return { step };
  }

  // Both APIs give a remaining lifetime, not a TTL starting on receipt.
  // Keep the first deadline for repeated samples, even across a failed poll.
  function deadline(data, timestamp, sent, received, last, house = false) {
    // Date.parse truncates HOUSE microseconds, including at the +250 ms boundary.
    if (typeof timestamp !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,6})?(?:Z|\+00:00)$/.test(timestamp) ||
        (house && !timestamp.endsWith('Z'))) return null;
    const seconds = timestamp.slice(0, 19), base = Date.parse(seconds + 'Z');
    if (!Number.isFinite(base) || new Date(base).toISOString().slice(0, 19) !== seconds) return null;
    const stamp = base / 1000 + Number(timestamp.match(/\.\d+/)?.[0] ?? 0);
    const age = data?.age_seconds, remaining = data?.fresh_for_seconds;
    if (data?.schema_version !== 1 || data.read_only !== true || data.status !== 'live' ||
        stamp > received.utc + (house ? 0.25 : 5) || !Number.isFinite(age) || age < 0 || !Number.isFinite(remaining) || remaining <= 0 ||
        age + remaining < 2.999 || age + remaining > 120.001 || !coherent(sent, received) ||
        (last && stamp < last.stamp)) return null;
    // Like automation_http::meter, check age at receipt, without adding RTT
    // to the tolerance. Deduct the full round trip from the reported lifetime.
    if (house && (stamp < 0 || age > 120 || remaining > 120 || received.utc - stamp > 120 ||
        Math.abs(received.utc - stamp - age) > 2)) return null;
    const elapsed = Math.max(received.now - sent.now, received.utc - sent.utc);
    const life = Math.min(remaining - elapsed, stamp + age + remaining - received.utc);
    if (elapsed >= 3 || life <= 0) return null;
    const same = last?.stamp === stamp;
    const until = { stamp, now: Math.min(received.now + life, same ? last.now : Infinity),
      utc: Math.min(received.utc + life, same ? last.utc : Infinity) };
    return fresh(until, received) ? until : null;
  }
  function fresh(until, clock) { return until && clock.now < until.now && clock.utc < until.utc; }
  function liveSample(state, meter, needsHouse, sent, received, last = {}) {
    const box = deadline(state, state?.timestamp, sent, received, last.box), v = state?.values;
    if (!box || state.broker_connected !== true || state.availability !== 'online' || state.last_success_at !== state.timestamp ||
        v?.error_code !== 0 || !Array.isArray(v.voltage_v) || v.voltage_v.length !== 3 ||
        !v.voltage_v.every(n => Number.isFinite(n) && n >= 0) || !range(v.active_power_w, 0, 4294967295)) return null;
    const house = needsHouse ? deadline(meter, meter?.fetched_at, sent, received, last.house, true) : null;
    if (needsHouse && (!house || !Number.isFinite(meter.power_w))) return null;
    return { box, house, values: { voltage_v: v.voltage_v, active_power_w: v.active_power_w,
      power_w: needsHouse ? meter.power_w : null } };
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = { createPreview, scheduleContains, liveSample };
  if (typeof document === 'undefined') return;
  const field = name => document.getElementById('preview-' + name);
  const section = document.getElementById('preview');
  if (!section) return;
  const source = field('source'), mode = field('mode');
  const clock = () => ({ now: performance.now() / 1000, utc: Date.now() / 1000 });
  const fmt = new Intl.NumberFormat('de-AT', { maximumFractionDigits: 3 });
  const watts = value => Number.isFinite(value) ? fmt.format(value) + ' W' : '—';
  const amps = value => fmt.format(value / 1000) + ' A';
  function text(id, value) {
    const el = field(id);
    if (el.textContent !== value) el.textContent = value;
  }
  function render(message, result = null) {
    const waiting = result?.remaining_seconds > 0;
    field('countdown').hidden = !waiting;
    field('results').hidden = !result;
    text('countdown', waiting ? 'Noch ' + result.remaining_seconds + ' s bei unverändertem Ziel.' : '');
    text('status', message);
    if (!result) {
      for (const el of field('results').querySelectorAll('dd')) el.textContent = '';
      return;
    }
    const r = result;
    text('flow', r.budget_w === null ? 'Ohne PV-Grenze' : watts(Math.abs(r.grid_w)) +
      (r.grid_w < 0 ? ' Einspeisung' : r.grid_w > 0 ? ' Bezug' : ' ausgeglichen'));
    text('import', watts(r.max_import_w));
    text('credit', watts(r.credit_w));
    text('budget', watts(r.budget_w));
    text('basis', r.volts ? r.phases + ' × ' + fmt.format(r.volts) + ' V (höchste gültige Spannung)' : 'Spannung unbekannt');
    text('cap', r.limited_by.join(' / ') + ': ' + amps(r.cap_ma) + ' · auf ganze A abrunden');
    text('target', amps(r.target_ma));
    text('power', watts(r.power_w));
    text('current', amps(r.current_ma));
  }
  function show(r) {
    if (r.target_ma === null) return render('Vorschau: ' + r.reason);
    const waiting = { resuming: 'Warten auf Wiederaufnahme.', pausing: 'Warten auf Pause.', adjusting: 'Warten auf Stromanpassung.' };
    const message = r.remaining_seconds !== null ? waiting[r.status] : r.current_ma ? 'Laden mit ' + amps(r.current_ma) + '.' : 'Pausiert.';
    render(('Vorschau: ' + message + ' ' + r.reason).trim(), r);
  }
  function read(name) {
    const input = field(name);
    return input.validity.valid && Number.isFinite(input.valueAsNumber) ? input.valueAsNumber : null;
  }
  function cap(name) {
    const value = read(name);
    return value === null ? null : Math.round(value * 1000);
  }

  let trial = null, timer = null, request = null, previousClock = null;
  let sample = null, last = {}, nextPoll = 0, liveMessage = '';
  function stop(message = 'Vorschau aus.') {
    clearInterval(timer);
    request?.abort();
    trial = request = timer = previousClock = sample = null;
    source.value = 'off';
    field('body').hidden = true;
    render(message);
  }
  function available(at) {
    return sample && fresh(sample.box, at) && (!sample.house || fresh(sample.house, at));
  }
  async function poll(sent) {
    const controller = new AbortController();
    request = controller;
    nextPoll = sent.now + 1;
    const timeout = setTimeout(() => controller.abort(), 3000);
    const needsHouse = trial.needsHouse;
    const get = async path => {
      let data = null;
      try {
        const response = await fetch(path, { method: 'GET', cache: 'no-store', redirect: 'error', signal: controller.signal });
        if (response.status === 200) data = await response.json();
      } catch (_) { /* A missing source also interrupts the trial's timer. */ }
      if (request !== controller || controller.signal.aborted) return null;
      const received = clock();
      if (!coherent(sent, received) || data?.status === 'clock_error') {
        stop('Zeitfehler. Vorschau erneut wählen.');
        return null;
      }
      // Invalidate immediately, even while the other endpoint is pending.
      // Only a complete pair, rechecked at the later time, can advance the trial.
      const valid = path === '/api/state' ? liveSample(data, null, false, sent, received, last) :
        Number.isFinite(data?.power_w) && deadline(data, data.fetched_at, sent, received, last.house, true);
      if (valid) return data;
      sample = null;
      trial.engine = createPreview();
      liveMessage = 'Messwerte fehlen oder sind ungültig.';
      tick();
      return null;
    };
    let update = null;
    try {
      const [state, meter] = await Promise.all([get('/api/state'), needsHouse ? get('/api/smartmeter') : null]);
      if (request !== controller || controller.signal.aborted) return;
      const received = clock();
      if (!coherent(sent, received)) {
        stop('Zeitfehler. Vorschau erneut wählen.');
        return;
      }
      update = liveSample(state, meter, needsHouse, sent, received, last);
      if (update) last = { box: update.box, house: update.house || last.house };
    } catch (_) {
      controller.abort();
    } finally {
      clearTimeout(timeout);
      if (request === controller) {
        request = null;
        // Never bridge even a short gap between expiring and new data.
        if (!available(clock()) || !update) trial.engine = createPreview();
        sample = update;
        liveMessage = needsHouse ? 'Frische, gültige Wallbox- und Hauswerte erforderlich.' : 'Frische, gültige Wallboxwerte erforderlich.';
        tick();
      }
    }
  }
  function tick() {
    if (!trial) return;
    if (document.hidden || (trial.live && !navigator.onLine)) return stop('Vorschau unterbrochen. Eingang erneut wählen.');
    const at = clock();
    if (!coherent(previousClock, at)) return stop('Zeitfehler. Vorschau erneut wählen.');
    previousClock = at;
    const input = { ...trial.input, ...at };
    const problem = configurationError(input);
    if (problem) return render('Vorschau: ' + problem);
    if (!validCap(input.hardware_max_ma)) return render('Vorschau: Gerätegrenze eingeben (6–32 A).');
    if (trial.live) {
      if (!request && at.now >= nextPoll) void poll(at);
      if (!available(at)) {
        if (sample) { trial.engine = createPreview(); sample = null; }
        return render('Vorschau ausgesetzt. ' + liveMessage);
      }
      Object.assign(input, sample.values);
    } else {
      input.voltage_v = Array(3).fill(read('voltage'));
      input.power_w = read('grid');
      input.active_power_w = read('wallbox');
    }
    show(trial.engine.step(input));
  }
  function restart() {
    if (source.value === 'off') return stop();
    const config = window.EvseChargingDraft?.();
    const input = { config, mode: mode.value, hardware_max_ma: cap('hardware'), installation_max_ma: cap('installation') };
    const live = source.value === 'live';
    // Both input and change fire for the same edit, sometimes seconds apart.
    // Blurring a field or editing another profile must not restart a countdown.
    const key = JSON.stringify([live, mode.value, config?.installation, config?.[mode.value], input.hardware_max_ma, input.installation_max_ma]);
    if (trial?.key === key) return;
    clearInterval(timer);
    request?.abort();
    request = sample = null;
    nextPoll = 0;
    liveMessage = 'Warte auf Messwerte.';
    const needsHouse = feedback(mode.value, config?.[mode.value]);
    field('body').hidden = false;
    field('synthetic').hidden = live;
    field('live').hidden = !live;
    field('grid').disabled = !needsHouse;
    field('wallbox').disabled = !needsHouse || config?.installation?.meter_includes_wallbox !== true;
    trial = { key, live, needsHouse, engine: createPreview(), input };
    timer = setInterval(tick, 250);
    tick();
  }

  source.addEventListener('change', restart);
  function refresh() { if (trial) restart(); }
  mode.addEventListener('change', refresh);
  for (const id of ['installation', 'hardware']) field(id).addEventListener('input', refresh);
  for (const id of ['voltage', 'grid', 'wallbox']) field(id).addEventListener('input', tick);
  document.getElementById('charging-form').addEventListener('charging-draft', () => {
    if (!trial) return;
    if (document.getElementById('charging-fields').disabled) stop();
    else restart();
  });
  const category = section.closest('details');
  category.addEventListener('toggle', () => { if (!category.open) stop(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
  window.addEventListener('offline', () => { if (trial?.live) stop('Offline. Livewerte erneut wählen.'); });
  window.addEventListener('pagehide', () => stop());
  window.addEventListener('pageshow', () => stop());
  stop();
})();
