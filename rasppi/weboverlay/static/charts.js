(function (root) {
  'use strict';
  const RETENTION_MS = 15 * 60 * 1000, MAX_POINTS = 1200, MAX_GAP_MS = 10000;
  const STORAGE_KEY = 'evse-display-v1';
  // Only intervals admitted by the versioned wire validator may relax raw's 10s rule.
  const minuteEvidence = new WeakSet();
  const flatField = m => m.index === null ? m.field : `${m.field === 'current_a' ? 'current' : 'voltage'}_l${m.index + 1}_${m.field === 'current_a' ? 'a' : 'v'}`;
  function minuteAdjacent(a, b) {
    const x = a?.interval, y = b?.interval;
    return a?.source === 'sql' && b?.source === 'sql' && a.recordType === 'minute' && b.recordType === 'minute' &&
      minuteEvidence.has(x) && minuteEvidence.has(y) && x.complete && y.complete && !x.has_gap && !y.has_gap &&
      utc(x.to) === utc(y.from) && a.t === utc(x.from) + 30000 && b.t === utc(y.from) + 30000;
  }
  const sameProduct = (a, b) => (a.recordType === 'minute') === (b.recordType === 'minute');
  const metric = (id, label, field, group, index = null, divisor = 1, boolean = false) =>
    ({ id, label, field, group, index, divisor, boolean });
  const METRICS = [
    metric('power', 'Wirkleistung', 'active_power_w', 'power', null, 1000),
    metric('energy', 'Sessionenergie', 'session_energy_wh', 'energy', null, 1000),
    metric('limit', 'Wallbox-Stromlimit', 'current_limit_a', 'current'),
    ...[0, 1, 2].map(i => metric(`current-${i}`, `Strom L${i + 1}`, 'current_a', 'current', i)),
    ...[0, 1, 2].map(i => metric(`voltage-${i}`, `Spannung L${i + 1}`, 'voltage_v', 'voltage', i)),
    metric('plugged', 'Fahrzeug angesteckt', 'plugged_in', 'flags', null, 1, true),
    metric('charging', 'Lädt tatsächlich', 'charging', 'flags', null, 1, true),
    metric('below', 'Unter Sollstrom', 'below_commanded_current', 'flags', null, 1, true),
    metric('wallbox-error', 'Wallbox-Fehlercode', 'error_code', 'error'),
    metric('charging-state', 'Ladezustand', 'charging_state', 'state'),
    metric('charging-raw', 'Ladezustand (Rohwert)', 'charging_state_raw', 'raw'),
    metric('lock', 'Buchsenverriegelung (Rohwert)', 'socket_lock_state', 'lock')
  ];
  const GROUPS = [
    { id: 'power', label: 'Wirkleistung', unit: 'kW', zero: true },
    { id: 'current', label: 'Phasenströme und Wallbox-Limit', unit: 'A', zero: true },
    { id: 'voltage', label: 'Phasenspannungen', unit: 'V' },
    { id: 'energy', label: 'Sessionenergie', unit: 'kWh', zero: true },
    { id: 'flags', label: 'Anschluss und Ladestatus', unit: 'Nein / Ja', step: true, boolean: true },
    { id: 'error', label: 'Wallbox-Fehlercode', unit: 'Code', step: true, zero: true },
    { id: 'state', label: 'Ladezustand', unit: 'Code', step: true, zero: true },
    { id: 'raw', label: 'Ladezustand (Rohwert)', unit: 'Rohwert', step: true, zero: true },
    { id: 'lock', label: 'Buchsenverriegelung (Rohwert)', unit: 'Rohwert', step: true, zero: true }
  ];
  const defaults = () => ({ minutes: 5, selected: Object.fromEntries(METRICS.map(m => [m.id, true])) });
  function normalizePreferences(value) {
    const result = defaults();
    if (!value || typeof value !== 'object') return result;
    if ([1, 5, 15].includes(value.minutes)) result.minutes = value.minutes;
    for (const m of METRICS) {
      if (value.selected && Object.hasOwn(value.selected, m.id) && typeof value.selected[m.id] === 'boolean')
        result.selected[m.id] = value.selected[m.id];
    }
    return result;
  }
  function loadPreferences(storage) {
    try { return normalizePreferences(JSON.parse(storage.getItem(STORAGE_KEY))); }
    catch (_) { return defaults(); }
  }
  function savePreferences(storage, prefs) {
    try { storage.setItem(STORAGE_KEY, JSON.stringify(normalizePreferences(prefs))); return true; }
    catch (_) { return false; }
  }
  // Both pages share the original 16-field preference record. Update only the
  // edited fields of the latest record; a stale tab must not reset the other
  // page's hidden choices just because it changed one checkbox.
  function editPreferences(storage, fallback, selected, minutes) {
    let latest = fallback;
    try {
      const raw = storage.getItem(STORAGE_KEY);
      if (raw !== null) latest = JSON.parse(raw);
    } catch (_) { /* blocked or malformed: retain this page's choices */ }
    const next = normalizePreferences(latest);
    for (const m of METRICS) if (Object.hasOwn(selected, m.id) && typeof selected[m.id] === 'boolean') next.selected[m.id] = selected[m.id];
    if ([1, 5, 15].includes(minutes)) next.minutes = minutes;
    return next;
  }
  function readings(values) {
    return Object.fromEntries(METRICS.map(m => {
      const raw = m.index === null ? values[m.field] : values[m.field]?.[m.index];
      const value = m.boolean ? (typeof raw === 'boolean' ? Number(raw) : null) : raw;
      return [m.id, typeof value === 'number' && Number.isFinite(value) && value >= 0 &&
        value <= Number.MAX_SAFE_INTEGER ? value / m.divisor : null];
    }));
  }
  function createHistory() {
    let points = [], edges = [], barriers = [], lastStamp = null, lastClock = null, broken = true, revision = 0;
    let hardGap = false, minuteMode = false, sqlTail = -Infinity;
    let lastValues = null, lastPrune = null;
    const overlaps = (a, b, c, d) => a < d && b > c;
    function edge(from, to, blocked = false) {
      if (from === null || to <= from) return;
      const list = blocked ? barriers : edges;
      if (!list.some(e => e[0] === from && e[1] === to)) list.push([from, to]);
    }
    function prune(now) {
      if (points.length && points[0].t < now - RETENTION_MS) {
        points = points.filter(p => p.t >= now - RETENTION_MS).slice(-MAX_POINTS); revision++;
      }
      if (lastPrune === null || now < lastPrune || now - lastPrune >= 1000 ||
          edges.length > MAX_POINTS * 2 || barriers.length > MAX_POINTS * 2) {
        edges = edges.filter(e => e[1] >= now - RETENTION_MS).slice(-MAX_POINTS * 2);
        barriers = barriers.filter(e => e[1] >= now - RETENTION_MS).slice(-MAX_POINTS * 2);
        lastPrune = now;
      }
    }
    function gap(hard = true) {
      hardGap ||= hard;
      if (!broken) { broken = true; revision++; }
    }
    function clear() { points = []; edges = []; barriers = []; lastStamp = null; lastClock = null; lastValues = null; lastPrune = null; broken = true; hardGap = false; minuteMode = false; sqlTail = -Infinity; revision++; }
    return {
      gap, clear,
      importHistory(batch, now = Date.now()) {
        const incoming = validateHistory(batch, now);
        if (!incoming) return false;
        if (batch.status !== 'ok') return true;
        // Validation finishes before touching any retained state or live anchors.
        const signature = () => JSON.stringify({ points: points.map(({ t, values, source, seriesBreak, interval, recordType }) =>
          ({ t, values, source, seriesBreak, interval, recordType })), edges, barriers });
        const before = signature(), oldRevision = revision;
        if (batch.schema_version === 3) {
          minuteMode = true;
          sqlTail = incoming.length ? Math.max(...incoming.map(p => p.interval ? utc(p.interval.to) : p.t)) : -Infinity;
          points = points.filter(p => p.source === 'live' && p.t > sqlTail);
          // Raw SQL evidence must not heal a cutover or a newly missing capture.
          edges = edges.filter(e => e[0] > sqlTail);
        }
        for (let i = 1; i < incoming.length; i++) {
          const a = incoming[i - 1], b = incoming[i];
          edge(a.t, b.t, b.breakBefore || a.error || b.error);
        }
        for (const row of incoming) {
          const old = points.find(p => p.t === row.t);
          if (!old) {
            if (row.t < now - RETENTION_MS || (points.length === MAX_POINTS && row.t < points[0].t)) continue;
            if (points.length === MAX_POINTS) points.shift();
            points.push(row); points.sort((a, b) => a.t - b.t); continue;
          }
          for (const m of METRICS) old.seriesBreak[m.id] ||= row.seriesBreak[m.id];
          if (old.source === 'sql' && compareReceipt(old, row) < 0) {
            old.values = row.values; old.received = row.received; old.id = row.id;
          }
        }
        points.sort((a, b) => a.t - b.t);
        prune(now);
        revision = oldRevision + (signature() !== before ? 1 : 0);
        return true;
      },
      observe(view, now = Date.now()) {
        if (lastClock !== null && now < lastClock) {
          clear();
        } else if (lastClock !== null && now - lastClock > MAX_GAP_MS) gap(false);
        lastClock = now;
        prune(now);
        const t = utc(view.envelope?.timestamp);
        if (view.status !== 'live' || !view.values || !Number.isFinite(t) ||
            t > now + 5000 || t < now - RETENTION_MS) {
          const transportOnly = ['waiting', 'stale'].includes(view.status) ||
            (view.status === 'read_error' && view.envelope == null);
          gap(!transportOnly); return;
        }
        if (minuteMode && t <= sqlTail) return;
        if (lastStamp !== null && t < lastStamp) { gap(); return; }
        // API envelopes are replaced, never mutated, by the poller. A 100ms
        // freshness tick with the identical values object is not a new read.
        // Clock/pruning/failure checks above still run on every tick.
        if (!broken && t === lastStamp && view.values === lastValues) return;
        lastValues = view.values;
        const values = readings(view.values);
        if (t === lastStamp) {
          // Repeated HTTP polls don't create new measurements. At subsecond
          // reader intervals, schema-v1 timestamps only distinguish seconds:
          // keep the last values for that second, never fill an outage with them.
          const last = points.find(p => p.t === lastStamp && p.source === 'live');
          if (!broken && last && JSON.stringify(last.values) !== JSON.stringify(values)) {
            for (const m of METRICS) {
              if (last.values[m.id] === null || values[m.id] === null) last.seriesBreak[m.id] = true;
            }
            last.values = values; revision++;
          }
          return;
        }
        const old = points.find(p => p.t === t);
        if (hardGap) edge(lastStamp, t, true);
        else if (!broken && lastStamp !== null && t - lastStamp <= MAX_GAP_MS) edge(lastStamp, t);
        if (old) points.splice(points.indexOf(old), 1);
        if (points.length < MAX_POINTS || t >= points[0].t) {
          if (points.length === MAX_POINTS) points.shift();
          points.push({ t, values, source: 'live', recordType: 'raw', interval: null, seriesBreak: Object.fromEntries(METRICS.map(m =>
            [m.id, values[m.id] === null || !!old?.seriesBreak[m.id]])),
            breakBefore: broken || (lastStamp !== null && t - lastStamp > MAX_GAP_MS) });
        }
        points.sort((a, b) => a.t - b.t); prune(now);
        lastStamp = t; broken = false; hardGap = false; revision++;
      },
      get revision() { return revision; },
      get size() { return points.length; },
      window(now, minutes, includePredecessor = false) {
        const duration = [1, 5, 15].includes(minutes) ? minutes * 60000 : 300000;
        const visible = points.filter(p => p.t >= now - duration && p.t <= now);
        // Display-only context for an eligible segment crossing the left edge.
        // Not a new measurement and never permission to bridge an outage/seam.
        const prior = includePredecessor ? points.findLast(p => p.t < now - duration) : null;
        if (prior) visible.unshift(prior);
        return visible.map((p, i, list) =>
          ({ ...p, breakBefore: i === 0 || (() => {
            const prior = list[i - 1], a = prior.t, b = p.t;
            return !sameProduct(prior, p) || (minuteMode && prior.source !== p.source) ||
              (b - a > MAX_GAP_MS && !minuteAdjacent(prior, p)) || !edges.some(e => e[0] <= a && e[1] >= b) ||
              barriers.some(e => overlaps(a, b, e[0], e[1])) ||
              (hardGap && lastStamp !== null && b > lastStamp);
          })(),
            values: { ...p.values }, seriesBreak: { ...p.seriesBreak } }));
      }
    };
  }
  function compareReceipt(a, b) {
    return (a.received < b.received ? -1 : a.received > b.received ? 1 : 0) ||
      a.id.length - b.id.length || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
  }
  function utc(value) {
    if (typeof value !== 'string' || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,6})?(?:Z|\+00:00)$/.test(value)) return NaN;
    const t = Date.parse(value);
    if (!Number.isFinite(t) || new Date(t).toISOString().slice(0, 19) !== value.slice(0, 19)) return NaN;
    return t + Number((value.match(/\.(\d+)/)?.[1] || '').slice(3).padEnd(3, '0')) / 1000;
  }
  function validateHistory(batch, now) {
    const object = v => v && typeof v === 'object' && !Array.isArray(v);
    const keys = (v, names) => object(v) && Object.keys(v).length === names.length && names.every(k => Object.hasOwn(v, k));
    if (!Number.isFinite(now) || !keys(batch, ['schema_version', 'read_only', 'status', 'reason', 'generated_at', 'minutes', 'range', 'complete', 'samples']) ||
        ![1, 3].includes(batch.schema_version) || batch.read_only !== true || !['ok', 'disabled', 'unavailable'].includes(batch.status) ||
        typeof batch.reason !== 'string' || batch.reason.length > 1024 || batch.minutes !== 15 || typeof batch.complete !== 'boolean' ||
        !Array.isArray(batch.samples) || batch.samples.length > MAX_POINTS || !keys(batch.range, ['from', 'to'])) return null;
    const generated = utc(batch.generated_at), from = utc(batch.range.from), to = utc(batch.range.to);
    if (![generated, from, to].every(Number.isFinite) || generated > now + 5000 || generated < now - RETENTION_MS ||
        to > now + 5000 || to < now - RETENTION_MS || to - from !== RETENTION_MS || from < now - RETENTION_MS - 5000 ||
        (batch.status !== 'ok' && batch.samples.length)) return null;
    const result = [];
    for (const s of batch.samples) {
      if (!keys(s, ['id', 'timestamp', 'received_at', 'status', 'values', 'break_before', ...(batch.schema_version === 3 ? ['interval'] : [])]) ||
          typeof s.id !== 'string' || !/^(?:0|[1-9]\d{0,19})$/.test(s.id) ||
          (s.id.length === 20 && s.id > '18446744073709551615') || typeof s.break_before !== 'boolean' ||
          !['ok', 'error'].includes(s.status)) return null;
      const t = utc(s.timestamp), received = utc(s.received_at);
      if (![t, received].every(Number.isFinite) || t < from || t > to || t > now + 5000 || received > now + 5000) return null;
      let interval = null;
      if (batch.schema_version === 3 && s.interval !== null) {
        const v = s.interval, fields = METRICS.map(flatField);
        if (!keys(v, ['from', 'to', 'complete', 'has_gap', 'break_fields']) ||
            typeof v.complete !== 'boolean' || typeof v.has_gap !== 'boolean' ||
            !Array.isArray(v.break_fields) || v.break_fields.length > fields.length || new Set(v.break_fields).size !== v.break_fields.length ||
            v.break_fields.some(f => !fields.includes(f))) return null;
        const a = utc(v.from), z = utc(v.to);
        if (!Number.isFinite(a) || a % 60000 !== 0 || z !== a + 60000 || a < from || z > to ||
            t !== a + 30000 || received !== z || s.id !== String(a / 60000 + 1) || s.status !== 'ok') return null;
        interval = Object.freeze({ ...v, break_fields: Object.freeze([...v.break_fields]) });
      }
      const v = s.values;
      if (s.status === 'error') { if (v !== null) return null; }
      else {
        const fields = [...new Set(METRICS.map(m => m.field))];
        if (!keys(v, fields)) return null;
        for (const m of METRICS) {
          const value = v[m.field];
          const valid = n => n === null || (m.boolean ? typeof n === 'boolean' :
            typeof n === 'number' && Number.isFinite(n) && n >= 0 && n <= Number.MAX_SAFE_INTEGER &&
              (!['error', 'state', 'raw', 'lock'].includes(m.group) || (Number.isInteger(n) && n <= 4294967295)));
          if (m.index !== null ? !Array.isArray(value) || value.length !== 3 || !value.every(valid) : !valid(value)) return null;
        }
      }
      const values = readings(v || {});
      const receiptOrder = s.received_at.slice(0, 19) + '.' +
        (s.received_at.match(/\.(\d+)/)?.[1] || '').padEnd(6, '0') + 'Z';
      if (interval) minuteEvidence.add(interval);
      const row = { t, received: receiptOrder, id: s.id, source: 'sql', values, interval, recordType: interval ? 'minute' : 'raw',
        breakBefore: s.break_before || s.status === 'error' || !!interval && (!interval.complete || interval.has_gap), error: s.status === 'error',
        seriesBreak: Object.fromEntries(METRICS.map(m => [m.id, values[m.id] === null || !!interval?.break_fields.includes(flatField(m))])) };
      const previous = result.at(-1);
      if (previous && (!sameProduct(previous, row) || (interval && !minuteAdjacent(previous, row)))) row.breakBefore = true;
      if (previous && (t < previous.t || (t === previous.t && compareReceipt(previous, row) > 0))) return null;
      if (!previous && !s.break_before) return null;
      if (previous && t === previous.t) {
        row.breakBefore ||= previous.breakBefore;
        for (const m of METRICS) row.seriesBreak[m.id] ||= previous.seriesBreak[m.id];
        result[result.length - 1] = row;
      } else result.push(row);
    }
    return result;
  }
  function buildPlot(points, group, selected, start, end, geometry = { width: 500, height: 225, left: 62, right: 482, top: 25, bottom: 180 }, boundsOnly = false) {
    const metrics = METRICS.filter(m => m.group === group.id && selected[m.id]);
    const connects = (previous, p, m) => previous && previous.values[m.id] !== null && p.values[m.id] !== null &&
      !p.breakBefore && !p.seriesBreak?.[m.id] && !previous.seriesBreak?.[m.id] && sameProduct(previous, p) && p.t > previous.t &&
      (p.recordType === 'minute' ? minuteAdjacent(previous, p) : p.t - previous.t <= MAX_GAP_MS);
    const edgeValue = (previous, p, m) => group.step ? previous.values[m.id] : previous.values[m.id] +
      (p.values[m.id] - previous.values[m.id]) * (start - previous.t) / (p.t - previous.t);
    const visible = boundsOnly ? points : points.filter(p => p.t >= start && p.t <= end);
    const intersections = new Map();
    if (!boundsOnly && visible.length) {
      const prior = points.findLast(p => p.t < start), first = visible[0];
      for (const m of metrics) if (connects(prior, first, m)) intersections.set(m.id, edgeValue(prior, first, m));
    }
    // An ineligible/old predecessor must not flatten visible data via the axis.
    // For an eligible edge, include only the displayed intersection, not its
    // hidden endpoint. Bounds-only archive input has no raw timestamps.
    const numbers = visible.flatMap(p => metrics.map(m => p.values[m.id])).filter(v => v !== null)
      .concat([...intersections.values()]);
    let lo = group.zero || group.boolean ? 0 : numbers.length ? Math.min(...numbers) : 0;
    let hi = group.boolean ? 1 : numbers.length ? Math.max(...numbers) : 1;
    if (hi <= lo) { lo = Math.max(0, lo - 1); hi += 1; }
    if (!group.boolean) {
      const padding = (hi - lo) * 0.08;
      if (!group.zero) lo = Math.max(0, lo - padding);
      hi += padding;
    }
    const x = t => geometry.left + (t - start) / Math.max(1, end - start) * (geometry.right - geometry.left);
    const y = v => geometry.bottom - (v - lo) / (hi - lo) * (geometry.bottom - geometry.top);
    const paths = boundsOnly ? [] : metrics.map(m => {
      let path = '', previous = null, last = null, segmentLast = null, segmentLength = 0;
      const markers = [];
      for (const p of points) {
        const value = p.values[m.id];
        if (value === null) {
          if (segmentLength === 1) markers.push(segmentLast);
          previous = null; segmentLength = 0; continue;
        }
        if (p.t < start) { previous = p; continue; }
        if (p.t > end) break;
        const px = x(p.t).toFixed(2), py = y(value).toFixed(2);
        const connect = connects(previous, p, m);
        if (connect && previous.t < start) {
          path += `M${geometry.left.toFixed(2)},${y(edgeValue(previous, p, m)).toFixed(2)}`;
          segmentLength = 1;
        }
        if (!connect) {
          if (segmentLength === 1) markers.push(segmentLast);
          segmentLength = 1;
        } else segmentLength++;
        path += !connect ? `M${px},${py}` : group.step ? `H${px}V${py}` : `L${px},${py}`;
        previous = p; last = { x: px, y: py, value, t: p.t }; segmentLast = last;
      }
      if (segmentLength === 1) markers.push(segmentLast);
      if (last && !markers.includes(last)) markers.push(last);
      // Thin isolated-point markers only after segmentation; never heal a gap
      // to make a flat series prettier. Pixel spacing prevents marker pills.
      const sparse = [];
      for (let i = markers.length - 1; i >= 0; i--) {
        const p = markers[i];
        if (!sparse.some(q => Math.abs(Number(q.x) - Number(p.x)) < 7 && Math.abs(Number(q.y) - Number(p.y)) < 5)) sparse.push(p);
      }
      return { metric: m, path, last, markers: sparse.reverse() };
    });
    return { lo, hi, paths, metrics, count: visible.length, geometry, points: visible };
  }
  const timeFmt = new Intl.DateTimeFormat('de-DE', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  const detailFmt = new Intl.NumberFormat('de-DE', { maximumSignificantDigits: 10 });
  function timeTicks(start, end, geometry, archive) {
    const { left, right } = geometry, span = right - left;
    const period = archive?.selection.period;
    const format = period === 'custom' && end - start < 86400000 ? 'hour' : period;
    const short = format && format !== 'custom';
    const steps = span >= 420 ? 4 : span >= (short ? 145 : 235) ? 2 : 1;
    // At minimum width the uint32 gutter leaves just 114 units for two
    // HH:mm:ss labels. Centre the first over its tick to use the empty
    // gutter below the value axis (allow 64 units per label plus a gap).
    const firstAnchor = span < 2 * 64 + 8 && left >= 32 ? 'middle' : 'start';
    return Array.from({ length: steps + 1 }, (_, i) => {
      const t = start + (end - start) * i / steps;
      return { t, x: left + span * i / steps, anchor: !i ? firstAnchor : i === steps ? 'end' : 'middle',
        text: archive ? root.OverlayCalendar.axisLabel(t, format, archive.range.timezone, true) : timeFmt.format(t) };
    });
  }
  // Calendar buckets can be sparse, clipped or different lengths (including
  // DST). Never stretch the returned subset to fill the whole requested year.
  function observationIndex(rows, t, archive) {
    let lo = 0, hi = rows.length;
    while (lo < hi) {
      const i = (lo + hi) >>> 1;
      if ((archive ? utc(rows[i].to) <= t : rows[i].t < t)) lo = i + 1;
      else hi = i;
    }
    if (archive) return lo < rows.length && utc(rows[lo].from) <= t ? lo : -1;
    // At either product seam a raw timestamp can be closer than the centre
    // of the minute containing t. Check both neighbours before snapping.
    for (const i of [lo, lo - 1]) {
      const interval = rows[i]?.interval;
      if (interval && utc(interval.from) <= t && t < utc(interval.to)) return i;
    }
    if (lo && (lo === rows.length || t - rows[lo - 1].t < rows[lo].t - t)) lo--;
    const row = rows[lo];
    return row && !row.interval && Math.abs(row.t - t) <= MAX_GAP_MS / 2 ? lo : -1;
  }
  function bindInspection(figure, svg, id, label) {
    const readout = document.createElement('p');
    readout.setAttribute('class', 'plot-readout'); readout.setAttribute('id', `${id}-inspection`);
    figure.append(readout);
    svg.setAttribute('tabindex', '0');
    svg.setAttribute('aria-describedby', `${svg.getAttribute('aria-describedby') || ''} ${id}-inspection`.trim());
    svg.setAttribute('aria-keyshortcuts', 'ArrowLeft ArrowRight Home End Escape');
    const hint = 'Werte ansehen: tippen oder mit ← → auswählen.';
    let model = null, index = -1, selected = null;
    function show(i, missing = null) {
      const { rows, archive, geometry, cursor, start, end, describe, title } = model;
      index = i;
      const row = rows[i];
      selected = row ? archive ? (utc(row.from) + utc(row.to)) / 2 : row.t : null;
      const axis = t => root.OverlayCalendar.axisLabel(t, 'day', archive.range.timezone);
      let text = hint;
      if (row) {
        const stamp = archive ? `${axis(utc(row.from))} – ${axis(utc(row.to))} · ${archive.range.timezone}`
          : `${row.source === 'sql' ? 'SQL' : 'Browser'} · ${timeFmt.format(row.t)}${row.interval ? ' · Minutenwert' : ''}` +
            (row.interval && (!row.interval.complete || row.interval.has_gap || row.interval.break_fields.length) ? ' · Lücken / unvollständig' : '');
        text = `${stamp}\n${describe(row, i)}`;
      } else if (missing !== null) text = `${archive ? axis(missing) : timeFmt.format(missing)} · keine Messwerte`;
      const position = selected ?? missing;
      const visibility = position === null ? 'hidden' : 'visible';
      if (cursor.getAttribute('visibility') !== visibility) cursor.setAttribute('visibility', visibility);
      if (position !== null) {
        const x = geometry.left + (position - start) / (end - start) * (geometry.right - geometry.left);
        cursor.setAttribute('x1', x); cursor.setAttribute('x2', x);
      }
      if (readout.textContent !== text) readout.textContent = text;
      const active = String(position !== null);
      if (readout.getAttribute('data-active') !== active) readout.setAttribute('data-active', active);
      const name = position === null ? label : `${label}: ${text}`;
      if (title && title.textContent !== name) title.textContent = name;
      if (svg.getAttribute('aria-label') !== name) svg.setAttribute('aria-label', name);
    }
    svg.addEventListener('keydown', event => {
      if (!model || !['ArrowLeft', 'ArrowRight', 'Home', 'End', 'Escape'].includes(event.key)) return;
      event.preventDefault();
      const last = model.rows.length - 1;
      if (event.key === 'Escape' || last < 0) return show(-1);
      show(event.key === 'Home' ? 0 : event.key === 'End' ? last : event.key === 'ArrowRight'
        ? Math.min(last, index + 1) : index < 0 ? last : Math.max(0, index - 1));
    });
    function locate(event) {
      if (!model) return;
      const { start, end, rows, archive, geometry } = model;
      const box = svg.getBoundingClientRect();
      if (!box.width) return;
      const x = (event.clientX - box.left) * geometry.width / box.width;
      const fraction = Math.max(0, Math.min(1, (x - geometry.left) / (geometry.right - geometry.left)));
      const t = Math.min(end - .001, start + fraction * (end - start));
      const i = observationIndex(rows, t, archive);
      if (i !== index || i < 0) show(i, t);
    }
    svg.addEventListener('click', locate);
    svg.addEventListener('pointermove', event => {
      if (event.buttons === 1 || (model?.archive && event.pointerType === 'mouse')) locate(event);
    });
    return next => {
      const sameWindow = next && model && (next.archive ? model.archive && next.start === model.start && next.end === model.end
        : !model.archive && next.end - next.start === model.end - model.start);
      model = next;
      if (readout.hidden !== !next) readout.hidden = !next;
      if (!next) {
        selected = null; readout.textContent = ''; svg.setAttribute('aria-label', label); return;
      }
      const i = sameWindow && selected !== null ? observationIndex(next.rows, selected, next.archive) : -1;
      show(i >= 0 && (next.archive || next.rows[i].t === selected) ? i : -1);
    };
  }
  const api = { METRICS, GROUPS, RETENTION_MS, MAX_POINTS, MAX_GAP_MS, STORAGE_KEY,
    bindInspection, observationIndex, timeTicks,
    defaults, normalizePreferences, loadPreferences, savePreferences, editPreferences, readings, createHistory, buildPlot };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.OverlayCharts = api;

  api.mount = function () {
    const chartGrid = document.getElementById('chart-grid');
    const diagnosticGrid = document.getElementById('chart-diagnostics-grid');
    if (!chartGrid && !diagnosticGrid) return { update() {}, restore() {} };
    const history = createHistory();
    let storage;
    try { storage = root.localStorage; } catch (_) { storage = null; }
    let prefs = loadPreferences(storage), lastDraw = 0, lastRevision = -1, lastArchiveDraw = null;
    // Calendar mount publishes the initial selection synchronously. Its
    // onChange callback may schedule a frame before mount itself returns.
    let frame = null, pendingNow = null, layoutRevision = 0;
    const controls = new Map(), figures = new Map();
    const svgNS = 'http://www.w3.org/2000/svg';
    const fmt = new Intl.NumberFormat('de-DE', { maximumSignificantDigits: 4, notation: 'compact' });
    const codeFmt = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 0 });
    const node = (tag, text, attributes = {}, svg = false) => {
      const element = svg ? document.createElementNS(svgNS, tag) : document.createElement(tag);
      if (text !== null) element.textContent = text;
      for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, String(value));
      return element;
    };
    const colorClass = (m, g) => `series-${(m.index !== null ? m.index : m.id === 'limit' ? 3
      : METRICS.filter(item => item.group === g.id).findIndex(item => item.id === m.id)) % 4}`;
    for (const g of GROUPS) {
      const grid = g.step ? diagnosticGrid : chartGrid;
      if (!grid) continue;
      const figure = node('figure', null, { class: 'card chart-card', id: `chart-${g.id}` });
      figure.append(node('figcaption', `${g.label} · ${g.unit}`));
      const svg = node('svg', null, { viewBox: '0 0 500 225', role: 'img', 'aria-label': g.label }, true);
      const legend = node('ul', null, { class: 'chart-legend chart-options', 'aria-label': `Kurven auswählen · ${g.label}` });
      for (const m of METRICS.filter(item => item.group === g.id)) {
        const li = node('li', null), label = node('label', null, { class: colorClass(m, g) });
        const checkbox = node('input', null, { type: 'checkbox', id: `show-${m.id}` });
        checkbox.checked = prefs.selected[m.id]; controls.set(m.id, checkbox);
        checkbox.addEventListener('change', () => edit({ [m.id]: checkbox.checked }));
        label.append(checkbox, node('span', m.label)); li.append(label); legend.append(li);
      }
      const description = node('p', 'Warte auf erste Messwerte.', { class: 'chart-description' });
      figure.append(legend, svg, description); grid.append(figure);
      figures.set(g.id, { figure, svg, description, nodes: new Map(),
        inspect: bindInspection(figure, svg, `chart-${g.id}`, `${g.label} · ${g.unit}`) });
    }
    const source = document.getElementById('history-source'), detail = document.getElementById('history-detail');
    const browserNote = { source: source?.textContent, detail: detail?.textContent };
    const archive = root.OverlayCalendar?.createArchiveStore();
    let calendar = null;
    let archiveStatus = 'browser';
    const loader = figures.size && root.OverlayHistory ? root.OverlayHistory.createHistoryLoader({
      importHistory: (batch, now) => history.importHistory(batch, now),
      importArchive: (batch, now, selection) => {
        if (!archive?.importHistory(batch, now, selection)) return false;
        calendar?.loaded(batch);
        // Archive completion is its own rendering event, independent of MQTT
        // ticks (including a paused clock or currently unavailable live API).
        draw(Date.now()); return true;
      },
      onReset: () => { history.clear(); archive?.clear(); calendar?.reset(); lastArchiveDraw = null; draw(Date.now()); },
      onState: state => {
        archiveStatus = state.status;
        calendar?.status(state.status, !!archive?.view());
        lastArchiveDraw = null;
        draw(Date.now());
        if (!source || !detail) return;
        source.dataset.historyStatus = state.status;
        if (calendar?.selection) {
          const snapshot = archive?.view();
          source.textContent = 'Kalenderarchiv';
          detail.textContent = `${state.status === 'ok' ? state.complete ? 'Historisch.' : 'Historisch · Lücken oder Verarbeitung offen.'
            : state.status === 'browser' ? 'Wird geladen.' : snapshot ? 'Abruf fehlgeschlagen · bisherige Daten.' : 'Archiv nicht verfügbar.'}`;
        } else if (!state.loaded && ['browser', 'disabled'].includes(state.status)) {
          source.textContent = browserNote.source; detail.textContent = browserNote.detail;
        } else {
          source.textContent = state.loaded ? 'Wallbox-Archiv' : 'Live-Verlauf';
          detail.textContent = state.loaded
            ? `${state.status === 'ok' ? state.complete ? 'Archiv geladen.' : 'Archiv unvollständig.'
              : 'Abruf fehlgeschlagen · bisherige Archivdaten.'}`
            : 'Archiv nicht verfügbar · nur Browserverlauf seit Seitenöffnung.';
        }
        lastRevision = -1;
      }
    }) : null;
    if (loader) {
      loader.setVisible(!document.hidden);
      document.addEventListener('visibilitychange', () => loader.setVisible(!document.hidden));
      root.addEventListener('pagehide', () => loader.setVisible(false));
      root.addEventListener('pageshow', () => loader.setVisible(!document.hidden));
    }
    const range = document.getElementById('chart-range');
    if (loader && archive) calendar = root.OverlayCalendar.mount({ document, loader, archive, storage,
      onChange: () => { layoutRevision++; lastRevision = -1; draw(Date.now()); } });
    if (range) {
      range.value = String(prefs.minutes);
      range.addEventListener('change', () => { loader?.invalidate(); edit({}, Number(range.value)); });
    }
    document.getElementById('reset-display')?.addEventListener('click', () => {
      edit(Object.fromEntries([...controls.keys()].map(id => [id, true])));
    });
    let writable = true;
    function edit(selected, minutes) {
      prefs = editPreferences(writable ? storage : null, prefs, selected, minutes);
      writable = savePreferences(storage, prefs);
      apply();
    }
    function apply() {
      if (range) range.value = String(prefs.minutes);
      for (const [id, checkbox] of controls) checkbox.checked = prefs.selected[id];
      layoutRevision++; lastRevision = -1; draw(Date.now());
    }
    function draw(now) {
      pendingNow = now;
      // Visibility/pageshow already invalidate layout and request a fresh frame.
      // Do not enqueue background frames for reset/import notifications.
      if (document.hidden) return;
      if (frame !== null) return;
      frame = root.requestAnimationFrame(() => {
        frame = null;
        if (!document.hidden) render(pendingNow);
      });
    }
    function render(now) {
      const archiveMode = !!calendar?.selection;
      const archiveKey = archiveMode ? `${archive?.revision}:${layoutRevision}` : null;
      if (archiveMode && archiveKey === lastArchiveDraw) { lastDraw = now; lastRevision = history.revision; return; }
      lastArchiveDraw = archiveKey;
      const archived = archiveMode ? archive?.view() : null;
      const points = archiveMode ? [] : history.window(now, prefs.minutes, true);
      const start = archived ? Date.parse(archived.range.from) : now - prefs.minutes * 60000;
      const end = archived ? Date.parse(archived.range.to) : now;
      // Read card geometry together, before any SVG writes cause layout work.
      const widths = new Map();
      for (const [id, { figure }] of figures) {
        if (METRICS.some(m => m.group === id && prefs.selected[m.id]))
          widths.set(id, Math.max(240, Math.round(figure.getBoundingClientRect().width - 40)));
      }
      for (const g of GROUPS.filter(g => figures.has(g.id))) {
        const entry = figures.get(g.id), { figure, svg, description } = entry;
        const enabled = METRICS.some(m => m.group === g.id && prefs.selected[m.id]);
        svg.toggleAttribute('hidden', !enabled || (archiveMode && !archived));
        figure.hidden = false;
        if (!enabled) {
          entry.inspect(null);
          if (description.textContent !== 'Keine Kurve ausgewählt.') description.textContent = 'Keine Kurve ausgewählt.';
          continue;
        }
        if (archiveMode && !archived) {
          // No server-confirmed calendar bounds: never display a live-window
          // axis for an old selection, nor retain an inspected previous plot.
          entry.inspect(null);
          svg.replaceChildren(); entry.nodes.clear();
          description.textContent = archiveStatus === 'browser' ? 'Archiv wird geladen.'
            : archiveStatus === 'disabled' ? 'Archiv ist deaktiviert.' : 'Archiv nicht verfügbar · keine Archivmesswerte darstellbar.';
          continue;
        }
        const width = widths.get(g.id);
        const height = Math.max(230, Math.min(280, Math.round(width * .5)));
        // Raw uint32 codes need space for complete integer labels. Uncertain
        // archive states get a separate lane below, never at a numeric value.
        const geometry = { width, height, left: g.step && !g.boolean ? 108 : g.boolean ? 54 : 64,
          right: width - 18, top: 20, bottom: height - (g.step ? 52 : 42) };
        const plot = archived ? root.OverlayCalendar.buildSummaryPlot(archived, g, prefs.selected, api, geometry)
          : buildPlot(points, g, prefs.selected, start, end, geometry);
        // Keep the card/checkboxes reachable even if every series is off.
        if (svg.getAttribute('viewBox') !== `0 0 ${width} ${height}`) svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
        if (svg.getAttribute('data-bucket-count') !== String(plot.bucketCount || 0))
          svg.setAttribute('data-bucket-count', String(plot.bucketCount || 0));
        const used = new Set();
        const put = (key, tag, text, attributes = {}) => {
          used.add(key);
          let element = entry.nodes.get(key);
          if (!element) { element = node(tag, null, {}, true); entry.nodes.set(key, element); svg.append(element); }
          for (const [name, value] of Object.entries(attributes))
            if (element.getAttribute(name) !== String(value)) element.setAttribute(name, String(value));
          if (text !== null && element.textContent !== text) element.textContent = text;
          return element;
        };
        const title = put('title', 'title', null);
        const ticks = g.boolean ? [0, 1] : [...new Set(Array.from({ length: 5 }, (_, tick) => {
          const value = plot.lo + (plot.hi - plot.lo) * tick / 4;
          return g.step ? Math.min(Math.floor(plot.hi), Math.max(Math.ceil(plot.lo), Math.round(value))) : value;
        }))];
        for (const [tick, value] of ticks.entries()) {
          const yPos = geometry.bottom - (geometry.bottom - geometry.top) * (value - plot.lo) / (plot.hi - plot.lo);
          put(`grid-${tick}`, 'line', null, { x1: geometry.left, x2: geometry.right, y1: yPos, y2: yPos, class: 'chart-gridline' });
          put(`axis-${tick}`, 'text', g.boolean ? (value === 0 ? 'Nein' : 'Ja') : (g.step ? codeFmt : fmt).format(value),
            { x: geometry.left - 9, y: yPos + 4, 'text-anchor': 'end', class: 'chart-axis' });
        }
        for (const [i, tick] of timeTicks(start, end, geometry, archived).entries())
          put(`time-${i}`, 'text', tick.text, { x: tick.x, y: height - 12, 'text-anchor': tick.anchor, class: 'chart-axis chart-time' });
        plot.paths.forEach(series => {
          const css = colorClass(series.metric, g);
          put(`line-${series.metric.id}`, 'path', null, { d: series.path,
            class: `chart-line ${css}${plot.lineMode ? ' archive-line' : ''}`, 'data-series': series.metric.id });
          // Keep every translucent envelope behind every solid value line,
          // independent of whether the first bucket happened to be uncertain.
          for (const kind of ['range', 'value']) for (const glyph of (series.renderPaths || []).filter(item => item.kind === kind))
            put(`${series.metric.id}-${glyph.kind}-${glyph.gap}`, 'path', null, { d: glyph.path,
              class: `summary-glyph summary-${glyph.kind} ${css}${glyph.gap ? ' summary-gap' : ''}`,
              'data-summary-series': series.metric.id });
          const marks = series.markers.map(p => `M${Number(p.x) - 1.5},${p.y}h3`).join('');
          if (marks) put(`markers-${series.metric.id}`, 'path', null, { d: marks,
            class: `chart-line chart-marker ${css}`, 'data-series-marker': series.metric.id });
          const stateMarks = (series.stateMarkers || []).map(p => `M${Number(p.x) - 2},${p.y}h4`).join('');
          if (stateMarks) put(`states-${series.metric.id}`, 'path', null, { d: stateMarks,
            class: `chart-line chart-marker ${css}`, 'data-state-last': series.metric.id });
          for (const quality of series.qualityPaths || []) put(`quality-${series.metric.id}-${quality.kind}`, 'path', null,
            { d: quality.path, class: `chart-state-quality ${css}`, 'data-state-quality': quality.kind,
              'data-state-series': series.metric.id });
        });
        const cursor = put('cursor', 'line', null, { y1: geometry.top, y2: geometry.bottom, class: 'plot-cursor' });
        for (const [key, element] of entry.nodes) if (!used.has(key)) { element.remove(); entry.nodes.delete(key); }
        entry.inspect({ start, end, geometry, cursor, title, archive: archived, rows: archived?.buckets || plot.points,
          describe(row, i) {
            if (archived) {
              if (!row.samples) return 'Intervall ohne Messwerte';
              // Coverage belongs to the stream, not to an individual field.
              return `Wallbox-Daten: ${row.coverage_seconds} s erfasst (nicht je Messwert)\n` +
                (plot.stateObservations ? 'Letzte beobachtete Intervallwerte\n' : '') +
                plot.paths.map(s => s.labelAt(i, true)).join('\n');
            }
            return plot.metrics.map(m => {
              const value = row.values[m.id];
              return `${m.label}: ${value === null ? 'unbekannt' : g.boolean ? value ? 'Ja' : 'Nein' : `${detailFmt.format(value)} ${g.unit}`}`;
            }).join('\n');
          } });
        const descriptionText = !plot.metrics.length ? 'Keine Kurve ausgewählt. Oben wieder einschalten.' : archiveMode ? archived
          ? `${g.id === 'energy' ? 'Letzter Sessionzähler' : plot.stateObservations ? 'Letzte Intervallwerte' : 'Kalenderverlauf'}${plot.paths.some(p => p.qualityPaths?.length) ? ' · Erfassungsqualität markiert' : ''}`
          : 'Keine Archivmesswerte.'
          : plot.count ? (g.id === 'energy' ? 'Letzter Sessionzähler' : 'Zeitverlauf')
            : 'Keine Messwerte im Zeitfenster.';
        if (description.textContent !== descriptionText) description.textContent = descriptionText;
      }
      lastDraw = now; lastRevision = history.revision;
    }
    writable = savePreferences(storage, prefs);
    apply();
    function resize() { layoutRevision++; lastRevision = -1; lastArchiveDraw = null; draw(Date.now()); }
    root.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) resize(); });
    root.addEventListener('pageshow', resize);
    return {
      restore() {
        // Another page may have changed the shared settings while this page
        // was frozen in the back/forward cache. Preserve session-only choices
        // if storage cannot be read, rather than resetting them silently.
        let raw;
        try { if (writable) raw = storage.getItem(STORAGE_KEY); } catch (_) { /* session-only */ }
        if (raw !== undefined) {
          try { prefs = normalizePreferences(JSON.parse(raw)); } catch (_) { prefs = defaults(); }
        }
        history.clear(); loader?.restore(); apply();
      },
      update(view, now = Date.now()) {
        loader?.tick();
        if (figures.size) history.observe(view, now);
        // Calendar frames are driven by archive/selection/layout changes only.
        // Live freshness and the SQL loader still advance independently.
        if (!calendar?.selection && (history.revision !== lastRevision || now - lastDraw >= 1000 || now < lastDraw)) draw(now);
      }
    };
  };
})(typeof window !== 'undefined' ? window : globalThis);
