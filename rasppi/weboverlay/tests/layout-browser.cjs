'use strict';
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const base = process.env.WEB_TEST_URL || 'http://127.0.0.1:8080';
const routes = ['/', '/diagramme', '/diagnose'];
const titles = { '/': 'Übersicht', '/diagramme': 'Diagramme', '/diagnose': 'Diagnose' };
const electrical = ['power', 'energy', 'limit', 'current-0', 'current-1', 'current-2', 'voltage-0', 'voltage-1', 'voltage-2'];
const diagnostic = ['plugged', 'charging', 'below', 'wallbox-error', 'charging-state', 'charging-raw', 'lock'];
const palettes = {
  dark: { bg: '#091520', surface: '#091520', 'surface-top': '#091520', border: '#333e48',
    text: '#f2f7ff', muted: '#9fafc3', accent: '#53e0ce', 'on-accent': '#0b1c25',
    blue: '#8bc7ec', 'blue-soft': '#1b3646', 'power-top': '#091520',
    'power-bg': '#091520', 'power-text': '#f2f7ff' },
  light: { bg: '#edf3f5', surface: '#edf3f5', 'surface-top': '#edf3f5', border: '#c5cfd5',
    text: '#112942', muted: '#52647a', accent: '#007578', 'on-accent': '#ffffff',
    blue: '#16638e', 'blue-soft': '#e3f0f7', 'power-top': '#edf3f5',
    'power-bg': '#edf3f5', 'power-text': '#112942' }
};

async function compactTheme(page, scheme) {
  const signature = await page.evaluate(tokens => {
    const root = getComputedStyle(document.documentElement);
    const probe = document.createElement('canvas').getContext('2d');
    const normalize = color => { probe.fillStyle = color; return probe.fillStyle; };
    return {
      tokens: Object.fromEntries(Object.keys(tokens).map(name =>
        [name, root.getPropertyValue(`--${name}`).trim().toLowerCase()])),
      badges: ['#status', '#grid-status'].flatMap(selector => {
        const element = document.querySelector(selector);
        if (!element || !element.getClientRects().length || element.textContent.trim() !== 'Live') return [];
        const style = getComputedStyle(element);
        return [{ selector, background: normalize(style.backgroundColor), color: normalize(style.color) }];
      }),
      weights: [...document.querySelectorAll('h1, h2, #power')].map(element =>
        ({ selector: element.id || element.tagName, weight: getComputedStyle(element).fontWeight,
          expected: element.matches('.summary-card .card-top h2') ? '650' : element.matches('h2') ? '600' : '400' }))
    };
  }, palettes[scheme]);
  assert.deepEqual(signature.tokens, palettes[scheme], `${scheme}: effective Dial palette`);
  if (locationPath(page) !== '/diagramme') assert(signature.badges.some(badge => badge.selector === '#status'), 'Live wallbox badge is checked');
  else assert.equal(await page.locator('#grid-status').count(), 1, 'Independent house-status badge is present');
  for (const badge of signature.badges) {
    assert.equal(badge.background, palettes[scheme].accent, `${scheme} ${badge.selector}: filled live badge`);
    assert.equal(badge.color, palettes[scheme]['on-accent'], `${scheme} ${badge.selector}: live foreground`);
  }
  for (const { selector, weight, expected } of signature.weights)
    assert.equal(weight, expected, `${selector}: restrained bold weight`);
}

async function layoutFreeze(page, width, route) {
  const layout = await page.evaluate(() => {
    const properties = (selector, names) => {
      const element = document.querySelector(selector);
      if (!element) return null;
      const style = getComputedStyle(element);
      return Object.fromEntries(names.map(name => [name, style[name]]));
    };
    return {
      shell: properties('.app-shell', ['display']),
      sidebar: properties('.sidebar', ['position', 'width']),
      main: properties('#main-content', ['paddingTop']),
      overview: properties('.overview', ['gridTemplateColumns', 'gap']),
      summary: properties('.summary-card', ['minHeight']),
      measurements: properties('.details-grid.measurements', ['gridTemplateColumns', 'gap'])
    };
  });
  assert.equal(layout.shell.display, width > 900 ? 'grid' : 'block', 'Unchanged shell breakpoint');
  assert.equal(layout.sidebar.position, width > 900 ? 'sticky' : 'static', 'Unchanged sidebar positioning');
  if (width > 900) assert.equal(layout.sidebar.width, '224px');
  assert.equal(layout.main.paddingTop, width > 900 ? '36px' : width > 480 ? '28px' : '24px');
  const bounds = await page.evaluate(() => {
    const main = document.getElementById('main-content');
    const box = main.getBoundingClientRect(), style = getComputedStyle(main);
    const header = main.querySelector('.page-header').getBoundingClientRect();
    return { left: box.left, right: box.right, width: box.width,
      viewport: document.documentElement.clientWidth,
      sidebarRight: document.querySelector('.sidebar').getBoundingClientRect().right,
      paddingLeft: parseFloat(style.paddingLeft), paddingRight: parseFloat(style.paddingRight),
      headerLeft: header.left, headerRight: header.right };
  });
  const expectedLeft = width > 900 ? bounds.sidebarRight : 0;
  const expectedPadding = width > 900 ? Math.min(44, Math.max(20, width * 0.03)) : width > 480 ? 24 : 16;
  const near = (actual, expected, message) => assert(Math.abs(actual - expected) <= 1,
    `${route} ${width}: ${message} (${actual} vs ${expected})`);
  near(bounds.left, expectedLeft, 'main begins immediately after sidebar');
  near(bounds.right, bounds.viewport, 'main reaches available viewport edge without a width cap');
  near(bounds.width, bounds.viewport - expectedLeft, 'main spans all available width');
  near(bounds.paddingLeft, expectedPadding, 'left content padding preserved');
  near(bounds.paddingRight, expectedPadding, 'right content padding preserved');
  near(bounds.headerLeft, bounds.left + bounds.paddingLeft, 'content respects left padding');
  near(bounds.headerRight, bounds.right - bounds.paddingRight, 'content respects right padding');
  if (route === '/') {
    // auto-fit reports collapsed empty tracks as 0px; they are not visible columns.
    const columns = grid => grid.gridTemplateColumns.trim().split(/\s+/)
      .filter(track => parseFloat(track) > 0).length;
    assert.equal(columns(layout.overview), 2, 'Full-width measured power above paired facts');
    const panels = await page.locator('.dashboard > section').evaluateAll(nodes => nodes.map(n => n.getBoundingClientRect().toJSON()));
    assert(width > 1200 ? panels[0].right < panels[1].left : panels[0].bottom < panels[1].top, 'Controls never overlap measurements');
    assert.equal(layout.overview.gap, width > 480 ? '16px' : '10px');
    assert.equal(layout.summary.minHeight, '0px');
    {
      const [power, energy, limit, vehicle] = await page.locator('.summary-card').evaluateAll(cards => cards.map(card => {
        const { left, right, top, bottom } = card.getBoundingClientRect(); return { left, right, top, bottom };
      }));
      near(power.left, energy.left, 'power spans left edge'); near(power.right, limit.right, 'power spans right edge');
      near(vehicle.left, power.left, 'vehicle spans left edge'); near(vehicle.right, power.right, 'vehicle spans right edge');
      near(energy.top, limit.top, 'energy and limit share one row'); assert(energy.right < limit.left);
      assert(power.bottom <= energy.top && Math.max(energy.bottom, limit.bottom) <= vehicle.top);
      if (width <= 1200) assert(panels[1].bottom < vehicle.top, 'Mobile controls precede vehicle details');
      else assert(vehicle.right < panels[1].left, 'Vehicle details stay beside the controls');
    }
    assert.equal(columns(layout.measurements), width >= 704 ? 2 : 1, 'Phase/house measurements retain auto-fit layout');
    assert.equal(layout.measurements.gap, '16px');
  }
}

function sample() {
  const timestamp = new Date().toISOString();
  return { schema_version: 1, read_only: true, status: 'live', reason: 'Aktuelle Wallbox-Messdaten',
    broker_connected: true, availability: 'online', timestamp, last_success_at: timestamp,
    age_seconds: 0, fresh_for_seconds: 10, error: null,
    values: { error_code: 7, socket_lock_state: 273, charging_state_raw: 33024, charging_state: 1,
      below_commanded_current: true, plugged_in: true, charging: false, current_limit_a: 6,
      current_a: [0, 0, 0], voltage_v: [235.7, 233.4, 235.3], active_power_w: 0, session_energy_wh: 0 } };
}
async function live(page) {
  await page.waitForFunction(() => {
    if (location.pathname === '/') return document.getElementById('status')?.textContent === 'Live';
    return document.getElementById('wallbox-warning')?.textContent.includes('7');
  });
}
async function paint(page) {
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => resolve())));
}
async function globals(page) {
  assert(await page.locator('#wallbox-warning').isVisible(), 'Current wallbox warning remains visible');
  assert.match(await page.locator('#wallbox-warning').innerText(), /7/);
  assert(await page.evaluate(() => {
    const main = document.getElementById('main-content');
    const content = [...main.children].filter(element => element.tagName !== 'NOSCRIPT');
    return content[0].matches('.page-header') && content[1].id === 'wallbox-warning';
  }), 'Warning follows the page header on every page');
  if (locationPath(page) === '/diagnose') {
    for (const id of ['status', 'reason', 'timestamp', 'freshness']) {
      assert(await page.locator(`#${id}`).isVisible(), `Diagnosis ${id} remains visible`);
      assert((await page.locator(`#${id}`).innerText()).trim());
    }
    assert.notEqual(await page.locator('#timestamp').innerText(), '—');
    assert(await page.locator('main > .status-panel.current-data').count() === 1,
      'Live status and timing belong to the diagnosis page');
    assert(await page.evaluate(() => {
      const content = [...document.getElementById('main-content').children].filter(element => element.tagName !== 'NOSCRIPT');
      return content[2].matches('.status-panel.current-data');
    }), 'Diagnosis starts with live status after its warning');
  } else {
    assert.equal(await page.locator('#reason, #timestamp, #freshness, .current-data').count(), 0,
      'Operator/timestamp/freshness details are diagnosis-only');
  }
}
function locationPath(page) { return new URL(page.url()).pathname; }
async function overflow(page, description) {
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth
    && document.body.scrollWidth <= innerWidth), description);
}
async function textContrast(page, scheme) {
  const ratios = await page.evaluate(() => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 1;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    function rgba(color) {
      context.clearRect(0, 0, 1, 1);
      context.fillStyle = color;
      context.fillRect(0, 0, 1, 1);
      return [...context.getImageData(0, 0, 1, 1).data];
    }
    function over(foreground, background) {
      const alpha = foreground[3] / 255;
      return foreground.slice(0, 3).map((value, i) => value * alpha + background[i] * (1 - alpha));
    }
    function luminance(rgb) {
      const linear = rgb.map(value => {
        const channel = value / 255;
        return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
      });
      return linear[0] * 0.2126 + linear[1] * 0.7152 + linear[2] * 0.0722;
    }
    // Composite transparent surface colors over their ancestors; no fixed palette.
    const root = getComputedStyle(document.documentElement);
    function contrast(element, background) {
      const foreground = over(rgba(getComputedStyle(element).color), background);
      const a = luminance(foreground), b = luminance(background);
      return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    }
    const ratios = ['body', '.status-panel', '.card', '.metadata', '.subtle',
      '.nav-link[aria-current="page"]', '#status', '#grid-status', '#wallbox-warning', 'summary', '#power'].flatMap(selector => {
      const element = document.querySelector(selector);
      if (!element || !element.getClientRects().length || getComputedStyle(element).visibility === 'hidden') return [];
      const ancestors = [];
      for (let node = element; node; node = node.parentElement) ancestors.unshift(node);
      let background = [255, 255, 255];
      for (const node of ancestors) background = over(rgba(getComputedStyle(node).backgroundColor), background);
      return { selector, ratio: contrast(element, background) };
    });
    // Computed backgroundColor alone misses the brighter end of a card gradient.
    for (const selector of ['.status-panel', '.card', '.metadata', '.subtle', '#power']) {
      for (const element of document.querySelectorAll(selector)) {
        if (!element.getClientRects().length || getComputedStyle(element).visibility === 'hidden') continue;
        const endpoints = element.id === 'power' ? ['power-top', 'power-bg'] : ['surface-top', 'surface'];
        for (const token of endpoints)
          ratios.push({ selector: `${selector} against --${token}`,
            ratio: contrast(element, rgba(root.getPropertyValue(`--${token}`).trim())) });
      }
    }
    return ratios;
  });
  for (const { selector, ratio } of ratios)
    assert(ratio >= 4.5, `${scheme} ${selector}: normal text contrast ${ratio.toFixed(2)} must be >= 4.5:1`);
}
async function systemTheme(page, scheme) {
  async function settle(expected) {
    await page.waitForFunction(value => getComputedStyle(document.documentElement).colorScheme === value
      && document.documentElement.dataset.effectiveTheme === value
      && getComputedStyle(document.body).backgroundColor === (value === 'dark' ? 'rgb(9, 21, 32)' : 'rgb(237, 243, 245)'), expected);
  }
  const colors = () => page.evaluate(() => ['body', '#main-content', '.card'].map(selector => {
    const style = getComputedStyle(document.querySelector(selector));
    return [style.backgroundColor, style.color];
  }));
  // Palette/contrast checks compare stable end states; the independent theme suite
  // still exercises the actual sliding motion with the normal motion preference.
  await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' });
  assert(await page.evaluate(value => matchMedia(`(prefers-color-scheme: ${value})`).matches, scheme));
  await settle(scheme);
  const initial = await colors();
  assert.equal(await page.locator('.card').first().evaluate(element => getComputedStyle(element).borderTopLeftRadius), '0px', 'Flat Dial sections');
  await compactTheme(page, scheme);
  await textContrast(page, scheme);
  await page.emulateMedia({ colorScheme: scheme === 'light' ? 'dark' : 'light', reducedMotion: 'reduce' });
  await settle(scheme === 'light' ? 'dark' : 'light');
  assert.notDeepEqual(await colors(), initial, 'System theme changes actual computed page colors');
  await compactTheme(page, scheme === 'light' ? 'dark' : 'light');
  await textContrast(page, scheme === 'light' ? 'dark' : 'light');
  await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' });
  await settle(scheme);
  assert.deepEqual(await colors(), initial, 'System theme restores without a theme control');
  await compactTheme(page, scheme);
}
async function setup(browser, options = {}, denied = false) {
  const context = await browser.newContext(options), errors = [], requests = [];
  // Independent inspection fixture: never contact the ESP32 MQTT gateway.
  await context.route('**/api/charging-mode', route => {
    assert.equal(route.request().method(), 'GET');
    return route.fulfill({ json: { schema_version: 1, status: 'disabled', csrf: null, automation_available: true, semantics: 'activation_requested' } });
  });
  await context.route('**/api/esp32-control', route => {
    assert.equal(route.request().method(), 'GET', 'No ESP32 commands in this fixture');
    return route.fulfill({ json: { status: 'unavailable', csrf: null, inspection: null,
      command: null, command_sent: false } });
  });
  if (denied) await context.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', { get() { throw new Error('Storage denied'); } });
  });
  await context.route('**/api/state', route => route.fulfill({ json: sample() }));
  await context.route('**/api/charging-settings', route => route.fulfill({ json: {
    schema_version: 1, status: 'disabled', csrf: null, automation_available: false
  } }));
  await context.route('**/api/wallbox-control', route => route.fulfill({ json: {
    status: 'unavailable', csrf: null, inspection: null, command: null, command_sent: false
  } }));
  context.on('page', page => {
    page.on('pageerror', error => errors.push(String(error)));
    page.on('console', message => {
      if (message.type() === 'error') errors.push({ text: message.text(), url: message.location().url });
    });
    page.on('request', request => requests.push({ method: request.method(), url: request.url(), document: page.url() }));
  });
  return { context, page: await context.newPage(), errors, requests };
}
function clean(run) {
  assert.deepEqual(run.errors, [], 'Console / page errors (including CSP violations)');
  for (const request of run.requests) {
    assert.equal(request.method, 'GET', 'No commands or other write requests');
    const url = new URL(request.url);
    assert.equal(url.origin, new URL(base).origin, 'No external resources');
    if (new URL(request.document).pathname === '/diagnose' && url.pathname.startsWith('/api/'))
      assert(['/api/state', '/api/history'].includes(url.pathname), `Diagnosis must not inspect controls or poll HOUSE: ${url.pathname}`);
    if (url.pathname === '/api/history') assert.equal(url.search, '?minutes=15');
    assert(routes.includes(url.pathname) || ['/api/state', '/api/smartmeter', '/api/history', '/api/house-history', '/api/charging-mode', '/api/charging-settings', '/api/wallbox-control', '/api/esp32-control'].includes(url.pathname)
      || url.pathname.startsWith('/static/') || ['/favicon.ico', '/manifest.webmanifest', '/service-worker.js'].includes(url.pathname), request.url);
  }
}

async function skipLinkState(page, visible) {
  const state = await page.locator('.skip-link').evaluate(link => {
    const style = getComputedStyle(link), rect = link.getBoundingClientRect();
    return { focused: document.activeElement === link, keyboard: link.matches(':focus-visible'),
      clip: style.clipPath, width: rect.width, height: rect.height,
      inViewport: rect.top >= 0 && rect.left >= 0 && rect.right <= innerWidth && rect.bottom <= innerHeight,
      aboveBrand: rect.bottom <= document.querySelector('.brand').getBoundingClientRect().top,
      hit: document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2) === link };
  });
  if (visible) {
    assert(state.focused && state.keyboard && state.inViewport && state.hit,
      `Keyboard skip link is visible, on screen and operable: ${JSON.stringify(state)}`);
    assert.equal(state.clip, 'none');
    assert(state.aboveBrand, 'Focused skip link does not cover the brand or navigation');
    assert(state.width > 40 && state.height >= 44, 'Keyboard skip link has readable text and a full target');
  } else {
    assert.equal(state.clip, 'inset(50%)', `Unfocused/non-keyboard skip link remains clipped: ${JSON.stringify(state)}`);
    assert.equal(state.width, 1);
    assert.equal(state.height, 1);
    assert.equal(state.hit, false, 'Hidden link cannot cover or intercept controls');
  }
}

(async () => {
  const browser = await chromium.launch({ headless: true });
  fs.mkdirSync('/artifacts', { recursive: true });
  try {
    for (const route of routes) for (const scheme of ['light', 'dark']) for (const width of [320, 390, 768, 1440, 1920, 2560]) {
      const run = await setup(browser, { viewport: { width, height: width >= 768 ? 1050 : 844 }, colorScheme: scheme });
      const { page, context } = run;
      try {
        const response = await page.goto(new URL(route, base).href);
        assert.equal(response.status(), 200);
        const csp = response.headers()['content-security-policy'];
        for (const directive of ["default-src 'self'", "script-src 'self'", "style-src 'self'",
          "connect-src 'self'", "object-src 'none'", "base-uri 'none'", "frame-ancestors 'none'", "form-action 'none'"])
          assert(csp && csp.split(';').some(part => part.trim() === directive), directive);
        assert(!/unsafe-inline|unsafe-eval/.test(csp));
        await live(page);
        assert.equal(await page.locator('h1').count(), 1);
        assert.equal(await page.locator('h1').innerText(), titles[route]);
        assert(await page.locator('h2').count() > 0);
        assert.equal(await page.locator('nav[aria-label="Hauptnavigation"]').count(), 1);
        assert.deepEqual(await page.locator('nav[aria-label="Hauptnavigation"] a').evaluateAll(links => links.map(a => a.getAttribute('href'))), [...routes, '/einstellungen']);
        assert.deepEqual(await page.locator('nav[aria-label="Hauptnavigation"] a').allTextContents().then(labels => labels.map(label => label.trim())), ['Übersicht', 'Diagramme', 'Diagnose', 'Settings']);
        const settings = page.getByRole('link', { name: 'Settings', exact: true });
        assert.equal(await settings.getAttribute('href'), '/einstellungen');
        assert.equal(await settings.locator('svg').count(), 1);
        assert.equal(await page.locator('.quick-controls').count(), 0);
        const navBoxes = await page.locator('nav[aria-label="Hauptnavigation"] a').evaluateAll(links => links.map(link => {
          const { x, y, width, height } = link.getBoundingClientRect(); return { x, y, width, height };
        }));
        if (width > 900) {
          assert(navBoxes.slice(1).every((box, i) => box.y >= navBoxes[i].y + navBoxes[i].height), 'Each navigation link has its own row');
        } else {
          assert(navBoxes.every(box => Math.abs(box.y - navBoxes[0].y) <= 1), 'Four compact navigation tabs in one row');
          assert(navBoxes.every(box => box.x >= 0 && box.x + box.width <= width), 'Tabs fit viewport');
        }
        assert.equal(await page.locator('nav [aria-current="page"]').count(), 1);
        assert.equal(await page.locator('nav [aria-current="page"]').getAttribute('href'), route);
        assert(await page.evaluate(() => {
          const ids = [...document.querySelectorAll('[id]')].map(el => el.id);
          return new Set(ids).size === ids.length;
        }), 'Unique DOM IDs');
         assert.deepEqual(await page.locator('form, input:not([type="checkbox"]), [role="button"], [role="checkbox"]').evaluateAll(nodes => nodes.map(n => n.id).sort()),
           route === '/' ? ['control-current', 'control-mode-custom', 'control-mode-manual', 'control-mode-pv'] : ['calendar-custom', 'calendar-date', 'calendar-from', 'calendar-to']);
         assert.deepEqual(await page.locator('button').evaluateAll(nodes => nodes.map(n => n.id).sort()),
           (route === '/' ? ['control-apply', 'control-minus', 'control-plus', 'control-start', 'control-stop', 'control-stop-inline', 'esp32-toggle'] :
             ['', '', '', '', '', '', '', 'calendar-load', 'calendar-next', 'calendar-now', 'calendar-prev', 'reset-display',
               ...(route === '/diagnose' ? ['read-limits'] : [])]).sort());
        if (route !== '/') {
          assert.equal(await page.locator('#reset-display').getAttribute('type'), 'button');
          assert.deepEqual(await page.locator('button[data-calendar-period]').evaluateAll(nodes =>
            nodes.map(node => node.dataset.calendarPeriod)), ['live', 'hour', 'day', 'week', 'month', 'year', 'custom']);
        }
        assert.equal(await page.locator('#theme-toggle').getAttribute('role'), 'switch');
        assert.equal(await page.locator('#theme-toggle').getAttribute('type'), 'checkbox');
        const boxes = page.locator('ul.chart-options input[type="checkbox"]');
        assert.equal(await page.locator('#metric-options, .display-options, .history-note').count(), 0);
        const metrics = route === '/' ? [] : route === '/diagramme' ? electrical : diagnostic;
        const figureCount = route === '/diagramme' ? 4 : 5;
        assert.deepEqual(await boxes.evaluateAll(inputs => inputs.map(input => input.id).sort()),
          metrics.map(id => `show-${id}`).sort(), 'Every preference is on its owning page');
        assert(await boxes.evaluateAll(inputs => inputs.every(input => input.checked && !input.disabled
          && [...input.labels].some(label => label.textContent.trim()))), 'Native labelled checkboxes');
        assert.equal(await page.locator('details[open]').count(), 0);
        if (route === '/') {
          assert.equal(await page.locator('.summary-card').count(), 4);
          for (const id of [...electrical, 'plugged', 'charging']) {
            assert.equal(await page.locator(`#${id}`).count(), 1, `Preserved wallbox metric ${id}`);
            assert.equal(await page.locator(`#show-${id}`).count(), 0, `No overview preference ${id}`);
          }
          assert.equal(await page.locator('#chart-grid, .chart-card, .chart-line').count(), 0);
          assert.equal(await page.locator('#power').innerText(), '0,00 kW');
          assert.equal(await page.locator('#plugged').innerText(), 'Ja');
          assert.equal(await page.locator('#charging').innerText(), 'Nein');
          assert.equal(await page.getByRole('heading', { name: 'Leistungsrahmen', exact: true }).count(), 0);
          assert.equal(await page.locator('.source-info').count(), 0);
          assert.equal(await page.locator('.details-grid.measurements #smartmeter').count(), 1);
          assert.equal(await page.locator('.details-grid.measurements #voltage-0').count(), 1);
          assert(await page.locator('#smartmeter').isVisible(), 'House data always visible');
          assert.equal(await page.locator('#below, #charging-raw, #lock, #wallbox-error, #charging-state').count(), 0, 'Detailed telemetry moved, not duplicated');
        } else if (route === '/diagramme') {
          assert.equal(await page.locator('#chart-grid > figure').count(), 4);
          const order = await page.evaluate(() => {
            const house = document.getElementById('smartmeter'), grid = document.getElementById('chart-grid');
            const toolbar = document.querySelector('.calendar-toolbar');
            return { dom: !!(house.compareDocumentPosition(grid) & Node.DOCUMENT_POSITION_FOLLOWING),
              belowControls: house.getBoundingClientRect().top >= toolbar.getBoundingClientRect().bottom,
              beforeWallbox: house.getBoundingClientRect().bottom <= grid.getBoundingClientRect().top };
          });
          assert(Object.values(order).every(Boolean), 'Shared controls, HOUSE first, then electrical curves at every viewport');
          assert.equal(await page.locator('#chart-diagnostics-grid, #chart-flags').count(), 0);
          assert.equal(await page.locator('#chart-grid svg[role="img"][aria-label]').count(), 4);
          await page.waitForFunction(() => document.querySelector('#chart-grid .chart-line'));
        } else {
          assert.equal(await page.locator('#chart-grid, #chart-house, #wallbox-control').count(), 0);
          assert.equal(await page.locator('#chart-diagnostics-grid svg[role="img"][aria-label]').count(), 5);
          await page.waitForFunction(() => document.querySelector('#chart-flags .chart-line'));
          for (const id of ['below', 'charging-raw', 'lock', 'wallbox-error', 'charging-state', 'last-success', 'read-error', 'broker', 'availability'])
            assert(await page.locator(`#${id}`).isVisible(), `Live diagnostic field ${id}`);
          assert.equal(await page.locator('#below').innerText(), 'Ja');
        }
        await globals(page);
        await layoutFreeze(page, width, route);
        await systemTheme(page, scheme);
        await overflow(page, `${route} ${scheme} ${width}: default`);
        const size = { 320: 'phone', 390: 'mobile', 768: 'tablet', 1440: 'desktop' }[width];
        const artifact = route === '/' ? 'dashboard' : route === '/diagramme' ? 'diagrams' : 'diagnostics';
        await skipLinkState(page, false);
        if (size) await page.screenshot({ path: `/artifacts/${artifact}-${scheme}-${size}.png`, fullPage: true });
        await skipLinkState(page, false);
        if (route === '/') {
          assert.equal(await page.locator('.control-details').count(), 0);
          assert(await page.locator('#charging').isVisible());
          assert.equal(await page.locator('#control-result[role="status"]').count(), 1);
          assert.equal(await page.locator('#reset-display').count(), 0);
        } else {
          assert.equal(await page.locator('#reset-display').innerText(), route === '/diagnose' ? 'Alle Diagnosekurven anzeigen' : 'Alle Kurven anzeigen');
          assert.equal(await page.locator('figure ul.chart-options').count(), figureCount);
          assert(await boxes.evaluateAll(inputs => inputs.every(input => input.getClientRects().length)),
            'Chart controls reachable directly on their owning page');
        }
        await overflow(page, `${route} ${width}: technical details`);
        if (route !== '/') {
          for (const box of await boxes.all()) await box.uncheck();
          await paint(page);
          assert(await boxes.evaluateAll(inputs => inputs.every(input => !input.checked)));
          await globals(page);
          assert.equal(await page.locator('#display-empty').count(), 0);
          assert.equal(await page.locator('figure:has(ul.chart-options):visible').count(), figureCount);
          assert.equal(await page.locator('figure:has(ul.chart-options) svg:visible').count(), 0);
          assert.equal(await page.locator('figure:has(ul.chart-options) svg[hidden]').count(), figureCount);
          assert.equal(await page.locator('ul.chart-options input:visible').count(), metrics.length);
          if (route === '/diagnose') assert.equal(await page.locator('#below').innerText(), 'Ja');
          await overflow(page, `${route} ${width}: all off`);
          // Shared all-off preferences must not hide any overview card or diagnostic value.
          await page.locator('nav a[href="/"]').click(); await live(page);
          assert.equal(await page.locator('.summary-card:visible').count(), 4);
          assert.equal(await page.locator('ul.chart-options, #reset-display').count(), 0);
          assert(await page.locator('#smartmeter').isVisible());
          assert.equal(await page.locator('[data-metric]:not(:visible), [data-metrics]:not(:visible)').count(), 0);
          await globals(page);
          await overflow(page, `${route} ${width}: overview ignores all-off preferences`);
          await page.locator(`nav a[href="${route}"]`).click(); await live(page);
          await paint(page);
          assert(await boxes.evaluateAll(inputs => inputs.every(input => !input.checked)));
          await page.locator('#reset-display').click();
          await paint(page);
          assert(await boxes.evaluateAll(inputs => inputs.every(input => input.checked)));
          assert.equal(await page.locator('#chart-grid svg[hidden], #chart-diagnostics-grid svg[hidden]').count(), 0);
        }
        if (await page.locator('.control-details[open] > summary').count())
          await page.locator('.control-details[open] > summary').click();
        clean(run);
      } finally { await context.close(); }
    }
    // Actual keyboard and pointer input; no focus/CSS injection or screenshot masking.
    // The isolated HTTP controls never reach MQTT or hardware.
    for (const width of [320, 390, 1440]) for (const scheme of ['light', 'dark']) {
      const run = await setup(browser, { viewport: { width, height: 844 }, colorScheme: scheme,
        hasTouch: width < 768, serviceWorkers: 'block' });
      const { page, context } = run;
      const payloads = [];
      let blocked = false;
      const inspection = { schema_version: 1, status: 'ok', minimum_ma: 6000, software_max_ma: 32000,
        id: 'a'.repeat(32), operation: 'inspect', reason: 'read_only_inspection', session: 'b'.repeat(32),
        lease: 'c'.repeat(32), fresh_for_seconds: 8, read_only: true, hardware_max_ma: 16000,
        installation_max_ma: 16000, effective_max_ma: 16000, firmware_raw: 123, write: null, preparation: null };
      await context.route('**/api/wallbox-control', route => {
        const post = route.request().method() === 'POST';
        const payload = post ? route.request().postDataJSON() : null;
        if (post) payloads.push(payload);
        if (blocked === 'address' && !post) return route.fulfill({ status: 403, json: {
          status: 'forbidden', csrf: null, command_sent: false, command: null, inspection: null
        } });
        if (blocked && !post) return route.fulfill({ json: {
          status: 'ok', csrf: 'fixture-csrf', command_sent: false, command: null,
          inspection: { ...inspection, status: 'unavailable', reason: 'modbus_unavailable',
            hardware_max_ma: null, effective_max_ma: null, firmware_raw: null,
            fresh_for_seconds: 0, lease: null }
        } });
        const ack = { status: 'acknowledged', attempted: true, acknowledged: true };
        return route.fulfill({ json: { status: 'ok', csrf: 'fixture-csrf', inspection, command_sent: post,
          command: post ? { ...inspection, operation: payload.operation, write: ack,
            preparation: payload.operation === 'start' ? ack : null } : null } });
      });
      try {
        await page.goto(new URL('/', base).href); await live(page);
        await skipLinkState(page, false);
        await page.keyboard.press('Tab');
        await skipLinkState(page, true);
        await page.keyboard.press('Tab');
        assert(await page.locator('.brand').evaluate(el => el === document.activeElement),
          'Skip link precedes the sidebar brand/navigation in the real Tab order');
        await skipLinkState(page, false);
        await page.keyboard.press('Shift+Tab');
        await skipLinkState(page, true);
        await page.keyboard.press('Enter');
        assert(await page.locator('#main-content').evaluate(el => el === document.activeElement));
        await skipLinkState(page, false);
        await page.keyboard.press('Tab');
        assert(await page.locator('#main-content').evaluate(el => el.contains(document.activeElement)),
          'Tab after skip activation continues inside main, bypassing navigation');
        await page.evaluate(() => scrollTo({top: document.body.scrollHeight, behavior:'instant'}));
        assert(await page.locator('#control-stop').evaluate(button => {
          const r = button.getBoundingClientRect();
          return document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2) === button;
        }), 'Original Stop remains reachable at page end');
        await page.locator('#control-stop').click();
        await page.waitForFunction(() => document.getElementById('control-result').textContent.includes('Protokoll-ACK'));
        const expected = [{ operation: 'stop', current_ma: 0 }];
        assert.deepEqual(payloads, expected, 'Exactly one synthetic Stop');
        assert(await page.locator('#control-result').evaluate(el => {
          const r = el.getBoundingClientRect();
          return r.top >= 0 && r.bottom <= innerHeight && document.elementFromPoint(r.x + 8, r.y + 8) === el;
        }), 'Stop feedback visible without scrolling back');
        // Disabling Stop while pending may move Chrome focus to body. Neither
        // outcome should reveal the skip link; record the actual focus/viewport.
        assert(await page.locator('.skip-link').evaluate(el => el !== document.activeElement));
        if (width < 768) assert(await page.evaluate(() => scrollY > 0), 'Mobile Stop scrolled the actual viewport');
        console.log('Skip after Stop:', width, scheme, await page.evaluate(() => ({
          focus: document.activeElement.id || document.activeElement.tagName, scrollY,
          layoutHeight: innerHeight, visualHeight: visualViewport?.height, visualOffset: visualViewport?.offsetTop
        })));
        await skipLinkState(page, false);
        await page.screenshot({ path: `/artifacts/skip-after-stop-${scheme}-${width}.png`, fullPage: true });
        await skipLinkState(page, false);
        // Verify native activation (not DOM dispatch) at the original viewport.
        const ready = () => page.waitForFunction(() => !document.getElementById('control-start').disabled);
        await ready();
        await page.locator('#mode-shortcut').click();
        await page.waitForFunction(() => {
          const option = document.querySelector('#mode-options label').getBoundingClientRect();
          const nav = document.querySelector('.sidebar nav').getBoundingClientRect();
          return option.top >= document.querySelector('.page-header').getBoundingClientRect().bottom &&
            option.bottom <= (innerWidth < 768 ? nav.top : innerHeight);
        });
        const beforeEdit = payloads.length;
        const slider = page.locator('#control-current');
        await slider.fill('6');
        assert(await page.locator('#control-minus').isDisabled());
        await slider.fill('16');
        assert(await page.locator('#control-plus').isDisabled());
        await slider.fill('9');
        for (const [step, amps] of [['plus', '10'], ['minus', '9']]) {
          const key = page.locator('#control-' + step);
          if (width < 768) await key.tap(); else await key.press('Enter');
          assert.equal(await slider.inputValue(), amps);
          assert.equal(await page.locator('#control-draft').textContent(), amps + ' A');
        }
        assert.equal(payloads.length, beforeEdit, 'Stepper edits only the draft');
        async function editorView(state) {
          assert.equal(await page.locator('#control-hint').isVisible(), state === 'ready');
          assert.equal(await slider.getAttribute('aria-describedby'), state === 'ready' ? 'control-hint' : 'control-status');
          assert.equal((await page.locator('.control-editor').innerText()).match(/Entwurf/g)?.length, 1);
          await page.locator('.control-editor').evaluate(el =>
            el.scrollIntoView({ block: 'center', behavior: 'instant' }));
          const visible = await page.evaluate(ready => {
            const top = document.querySelector('.page-header').getBoundingClientRect().bottom;
            const bottom = innerWidth <= 740 ? document.querySelector('.sidebar nav').getBoundingClientRect().top : innerHeight;
            return ['status', ...(ready ? ['hint'] : []), 'minus', 'plus', 'apply', 'start', 'stop-inline'].filter(id => {
              const el = document.getElementById('control-' + id), r = el.getBoundingClientRect();
              return r.top < top || r.bottom > bottom ||
                !el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
            });
          }, state === 'ready');
          assert.deepEqual(visible, [], state + ': status, limits and controls clear of header and navigation');
          const start = await page.locator('#control-start').boundingBox();
          const stop = await page.locator('#control-stop-inline').boundingBox();
          assert(Math.abs(start.y - stop.y) < 1 && stop.x >= start.x + start.width + 8 &&
            stop.height >= 58, state + ': Stop directly right of Start with separate touch targets');
          await page.screenshot({path: `/artifacts/dial-${state}-${width}-${scheme}.png`, animations: 'disabled'});
        }
        await editorView('ready');
        for (const input of width < 768 ? ['touch'] : ['mouse', 'keyboard']) {
          for (const [id, operation, label] of [['apply', 'set_current', 'Stromvorgabe'],
            ['start', 'start', 'Start'], ['stop-inline', 'stop', 'Stop']]) {
            const button = page.locator('#control-' + id);
            if (id !== 'stop') await button.evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
            if (input === 'touch') await button.tap();
            else if (input === 'keyboard') await button.press('Enter');
            else await button.click();
            await page.waitForFunction(name => document.getElementById('control-result').textContent
              .includes(name + ': Protokoll-ACK'), label);
            await ready();
            expected.push({ operation, current_ma: operation === 'stop' ? 0 : 9000 });
            assert.deepEqual(payloads, expected, `${width} ${scheme} ${input} ${id}`);
          }
          console.log('Control targets:', width, scheme, input, 'apply/start/stop');
        }
        // Also exercise an explicitly expanded layout viewport, independent of
        // which Chrome version implements fullPage via resize versus captureBeyondViewport.
        const height = await page.evaluate(() => document.documentElement.scrollHeight);
        await page.setViewportSize({ width, height });
        await skipLinkState(page, false);
        // A failed inspection must revoke the earlier successful inspection.
        // Use coordinates because locator.click/tap would wait for enabled.
        await page.setViewportSize({ width, height: 844 });
        blocked = true;
        await page.evaluate(() => dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })));
        await page.waitForFunction(() => document.getElementById('control-status').textContent === 'Keine Verbindung zur Wallbox.');
        for (const id of ['apply', 'start', 'stop-inline', 'stop']) {
          const button = page.locator('#control-' + id);
          assert(await button.isDisabled());
          await page.locator('#control-current').focus();
          assert(await button.evaluate(el => {
            el.focus();
            return document.activeElement !== el;
          }), 'Disabled actions cannot take keyboard focus');
          await page.keyboard.press('Enter');
          if (id !== 'stop') await button.evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
          const [x, y, hit] = await button.evaluate(el => {
            const r = el.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2;
            return [x, y, document.elementFromPoint(x, y) === el];
          });
          assert(hit, `Disabled ${id} is not obscured at ${width}px`);
          if (width < 768) await page.touchscreen.tap(x, y);
          else await page.mouse.click(x, y);
        }
        assert.deepEqual(run.errors, []);
        blocked = 'address';
        const denied = page.waitForResponse(response => response.status() === 403 &&
          response.request().method() === 'GET' &&
          response.url() === new URL('/api/wallbox-control', base).href);
        await page.evaluate(() => dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })));
        const forbidden = await denied;
        await page.waitForFunction(() => document.getElementById('control-status').textContent.includes('(403)'));
        for (const id of ['apply', 'start', 'stop-inline', 'stop']) assert(await page.locator('#control-' + id).isDisabled());
        await editorView('forbidden');
        // Chromium also reports this deliberately rejected GET to the console.
        // Require exactly one such message, only inside this negative case.
        assert.deepEqual(run.errors, [{
          text: 'Failed to load resource: the server responded with a status of 403 (Forbidden)',
          url: forbidden.url()
        }]);
        run.errors.shift();
        // Wait for a fresh read as a barrier and check requests as well as replies.
        blocked = false;
        await page.evaluate(() => dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })));
        await ready();
        assert.deepEqual(payloads, expected);
        assert.equal(run.requests.filter(r => r.method === 'POST').length, expected.length);
        console.log('Blocked controls: no POST', width, scheme);
        assert.deepEqual(run.errors, []);
      } finally { await context.close(); }
    }
    // Real keyboard navigation and shared persistence, without comparing changing clock text / SVG paths.
    const run = await setup(browser);
    try {
      await run.page.goto(new URL('/', base).href); await live(run.page);
      await run.page.keyboard.press('Tab');
      assert(await run.page.locator('.skip-link').evaluate(el => el === document.activeElement));
      await run.page.keyboard.press('Enter');
      assert(await run.page.locator('#main-content').evaluate(el => el === document.activeElement));
      await run.page.locator('nav a[href="/diagramme"]').focus(); await run.page.keyboard.press('Enter');
      await run.page.waitForURL(new URL('/diagramme', base).href); await live(run.page);
      await run.page.locator('ul.chart-options #show-power').uncheck();
      assert(await run.page.evaluate(() => localStorage.getItem('evse-display-v1') !== null));
      // Two independently mounted documents can hold different in-memory drafts.
      // A range edit or local reset must not overwrite the other route's choice.
      const diagnosis = await run.context.newPage();
      await diagnosis.goto(new URL('/diagnose', base).href); await live(diagnosis);
      await diagnosis.locator('#show-lock').uncheck();
      await run.page.bringToFront();
      await run.page.locator('#chart-range').selectOption('15');
      const choices = () => run.page.evaluate(() => JSON.parse(localStorage.getItem('evse-display-v1')));
      let shared = await choices();
      assert.equal(shared.minutes, 15); assert.equal(shared.selected.lock, false); assert.equal(shared.selected.power, false);
      await diagnosis.bringToFront(); await diagnosis.locator('#reset-display').click();
      shared = await choices();
      assert.equal(shared.minutes, 15); assert.equal(shared.selected.lock, true); assert.equal(shared.selected.power, false);
      await diagnosis.close(); await run.page.bringToFront();
      await run.page.locator('nav a[href="/"]').click(); await live(run.page);
      assert.equal(await run.page.locator('.summary-card:visible').count(), 4);
      assert(await run.page.locator('#power').isVisible());
      await run.page.locator('nav a[href="/diagramme"]').focus(); await run.page.keyboard.press('Enter');
      await run.page.waitForURL(new URL('/diagramme', base).href); await live(run.page);
      assert.equal(await run.page.locator('ul.chart-options #show-power').isChecked(), false);
      await run.page.reload(); await live(run.page);
      assert.equal(await run.page.locator('ul.chart-options #show-power').isChecked(), false);
      await run.page.evaluate(() => {
        const prefs = JSON.parse(localStorage.getItem('evse-display-v1'));
        prefs.selected.power = true;
        localStorage.setItem('evse-display-v1', JSON.stringify(prefs));
        const event = new Event('pageshow');
        Object.defineProperty(event, 'persisted', { value: true }); window.dispatchEvent(event);
      });
      await live(run.page);
      assert.equal(await run.page.locator('ul.chart-options #show-power').isChecked(), true,
        'Pageshow restores readable shared preferences');
      await run.page.goto(new URL('/diagnose', base).href); await live(run.page);
      await run.page.evaluate(() => {
        window.layoutMutations = 0;
        window.layoutObserver = new MutationObserver(records => { window.layoutMutations += records.length; });
        for (const id of ['status', 'reason']) window.layoutObserver.observe(document.getElementById(id),
          { childList: true, subtree: true, characterData: true });
        window.layoutTimestamp = document.getElementById('timestamp').textContent;
      });
      await run.page.waitForFunction(() => document.getElementById('timestamp').textContent !== window.layoutTimestamp);
      assert.equal(await run.page.evaluate(() => {
        window.layoutObserver.disconnect(); return window.layoutMutations;
      }), 0, 'Unchanged live status text is not repeatedly replaced during polling');
      clean(run);
    } finally { await run.context.close(); }
    for (const route of routes) {
      const denied = await setup(browser, {}, true);
      try {
        await denied.page.goto(new URL(route, base).href); await live(denied.page);
        const first = denied.page.locator(route === '/diagnose' ? '#show-charging' : '#show-power');
        if (route !== '/') {
          await first.uncheck(); assert.equal(await first.isChecked(), false);
        } else {
          assert.equal(await denied.page.locator('ul.chart-options, #reset-display').count(), 0);
          assert.equal(await denied.page.locator('.summary-card:visible').count(), 4);
        }
        await globals(denied.page);
        await denied.page.evaluate(() => {
          const event = new Event('pageshow');
          Object.defineProperty(event, 'persisted', { value: true }); window.dispatchEvent(event);
        });
        await live(denied.page);
        if (route !== '/')
          assert.equal(await first.isChecked(), false, 'Cached page keeps session-only choices without storage');
        else assert.equal(await denied.page.locator('.summary-card:visible').count(), 4);
        await denied.page.reload(); await live(denied.page);
        if (route !== '/') assert.equal(await first.isChecked(), true);
        else assert.equal(await denied.page.locator('.summary-card:visible').count(), 4);
        clean(denied);
      } finally { await denied.context.close(); }
    }
    const failure = await setup(browser);
    try {
      await failure.page.goto(new URL('/diagnose', base).href); await live(failure.page);
      await failure.page.route('**/api/state', route => route.fulfill({ json: {
        ...sample(), status: 'read_error', reason: '<img src=x onerror=alert(1)>',
        fresh_for_seconds: 0, values: null, error: 'Test-Lesefehler'
      } }));
      await failure.page.waitForFunction(() => document.getElementById('status').textContent === 'Lesefehler');
      assert.equal(await failure.page.locator('#freshness').innerText(), '—');
      assert.equal(await failure.page.locator('#reason').innerText(), '<img src=x onerror=alert(1)>');
      assert.equal(await failure.page.locator('img').count(), 1);
      assert.equal(await failure.page.locator('.brand-mark img[src="/static/icon.svg"]').count(), 1);
      assert(!await failure.page.locator('#wallbox-warning').isVisible(), 'Stale hardware warning not kept as current');
      clean(failure);
    } finally { await failure.context.close(); }
    console.log('Layout browser: overview, diagrams and diagnosis, dark/light, 320/390/768/1440/1920/2560px full content width, navigation, keyboard, CSP, storage and protected status passed');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
