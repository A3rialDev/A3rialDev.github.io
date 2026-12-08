(() => {
  'use strict';

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const clamp = (n, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, n));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const root = document.documentElement;

  /* ---------- Menu ---------- */
  const nav = $('#nav');
  const toggle = $('#nav-toggle');
  const navLinks = $$('#nav-links a');

  const menu = $('#nav-menu');
  const toggleLabel = $('#nav-toggle-label');
  const behind = [$('#main'), $('.footer')];
  const isOpen = () => nav.classList.contains('is-open');

  function setMenu(open) {
    if (open === isOpen()) return;
    nav.classList.toggle('is-open', open);
    root.classList.toggle('menu-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggleLabel.textContent = open ? 'Close menu' : 'Open menu';
    behind.forEach((el) => { el.inert = open; }); // the page behind can't be tabbed into or tapped
    if (open) menu.scrollTop = 0;
  }
  toggle.addEventListener('click', () => setMenu(!isOpen()));
  navLinks.forEach((a) => a.addEventListener('click', () => setMenu(false)));
  $('.nav__foot a').addEventListener('click', () => setMenu(false));
  /* Tab stays inside the bar and the menu while it's open. */
  nav.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab' || !isOpen()) return;
    const stops = $$('a, button', nav).filter((el) => el.offsetParent !== null);
    const first = stops[0];
    const last = stops[stops.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });
  /* A flick upwards on the menu closes it. */
  let flickY = null;
  menu.addEventListener('touchstart', (e) => { flickY = menu.scrollTop <= 0 && e.touches.length === 1 ? e.touches[0].clientY : null; }, { passive: true });
  menu.addEventListener('touchend', (e) => {
    if (flickY !== null && flickY - e.changedTouches[0].clientY > 90 && menu.scrollHeight <= menu.clientHeight + 1) setMenu(false);
    flickY = null;
  }, { passive: true });
  $('.brand').addEventListener('click', () => setMenu(false));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && nav.classList.contains('is-open')) {
      setMenu(false);
      toggle.focus();
    }
  });
  window.matchMedia('(min-width: 761px)').addEventListener('change', (e) => { if (e.matches) setMenu(false); });

  /* A highlight that glides to whichever link the pointer or focus is on,
     and settles back on the section in view. Pointer screens only. */
  const navBox = $('#nav-links');
  const pill = document.createElement('span');
  pill.className = 'nav__pill';
  pill.setAttribute('aria-hidden', 'true');
  navBox.prepend(pill);
  const pillLinks = navLinks.slice(0, -1);
  const finePointer = window.matchMedia('(hover: hover) and (min-width: 761px)');
  let overNav = false;

  function movePill(link) {
    if (!link || !finePointer.matches) { pill.classList.remove('is-on'); return; }
    const jump = !pill.classList.contains('is-on');
    pill.classList.toggle('is-jump', jump); // appear in place rather than slide in from the left
    pill.style.setProperty('--x', `${link.offsetLeft}px`);
    pill.style.setProperty('--w', `${link.offsetWidth}px`);
    if (jump) void pill.offsetWidth;
    pill.classList.add('is-on');
    if (jump) requestAnimationFrame(() => pill.classList.remove('is-jump'));
  }
  const activeLink = () => pillLinks.find((a) => a.classList.contains('is-active'));
  pillLinks.forEach((a) => {
    a.addEventListener('pointerenter', () => { overNav = true; movePill(a); });
    a.addEventListener('focus', () => movePill(a));
    a.addEventListener('blur', () => { if (!overNav) movePill(activeLink()); });
  });
  navLinks[navLinks.length - 1].addEventListener('pointerenter', () => { overNav = true; movePill(null); });
  navBox.addEventListener('pointerleave', () => { overNav = false; movePill(activeLink()); });
  window.addEventListener('resize', () => { if (pill.classList.contains('is-on')) movePill(activeLink()); });

  /* Mark the section in view in the nav. */
  if ('IntersectionObserver' in window) {
    const byId = new Map(navLinks.map((a) => [a.getAttribute('href').slice(1), a]));
    const spy = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        navLinks.forEach((a) => a.classList.remove('is-active'));
        const link = byId.get(entry.target.id);
        if (link) link.classList.add('is-active');
        if (!overNav && !navBox.contains(document.activeElement)) movePill(activeLink());
      }
    }, { rootMargin: '-45% 0px -55% 0px' });
    $$('main > section[id]').forEach((s) => spy.observe(s));
  }

  /* ---------- Command bar ---------- */
  const cmdForm = $('#cmd-form');
  const cmdInput = $('#cmd-input');
  const cmdRows = $$('#cmd-list a');
  const cmdStatus = $('#cmd-status');
  const cmdKey = $('#cmd-key');
  const cmdNone = $('#cmd-none');
  let matches = cmdRows;
  let demoing = false;

  const query = () => cmdInput.value.trim().replace(/^\/+/, '').toLowerCase();

  function filterCommands() {
    const q = query();
    const starts = cmdRows.filter((a) => a.dataset.cmd.startsWith(q));
    const loose = cmdRows.filter((a) => !starts.includes(a) && a.textContent.toLowerCase().includes(q));
    matches = q ? [...starts, ...loose] : cmdRows;
    const top = q ? matches[0] : null;

    cmdRows.forEach((a) => {
      a.classList.toggle('is-dim', Boolean(q) && !matches.includes(a));
      a.classList.toggle('is-top', a === top);
    });
    cmdNone.hidden = !q || matches.length > 0;
    cmdKey.hidden = !cmdNone.hidden;

    if (!q || demoing) cmdStatus.textContent = '';
    else if (top) cmdStatus.textContent = `Enter opens /${top.dataset.cmd}.`;
    else cmdStatus.textContent = `No command called /${q}. Try /plugins.`;
  }

  function runCommand(link) {
    cmdInput.value = '';
    filterCommands();
    cmdInput.blur();
    link.click();
  }

  cmdInput.addEventListener('input', filterCommands);
  cmdForm.addEventListener('submit', (e) => {
    e.preventDefault();
    if (query() && matches[0]) runCommand(matches[0]);
  });
  cmdInput.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' && matches[0]) {
      e.preventDefault();
      matches[0].focus();
    } else if (e.key === 'Escape' && cmdInput.value) {
      e.stopPropagation();
      cmdInput.value = '';
      filterCommands();
    }
  });
  cmdRows.forEach((a) => a.addEventListener('keydown', (e) => {
    const list = matches.length ? matches : cmdRows;
    const at = list.indexOf(a);
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      (list[at + 1] || list[0]).focus();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      (at > 0 ? list[at - 1] : cmdInput).focus();
    } else if (e.key.length === 1 && e.key !== ' ' && !e.ctrlKey && !e.metaKey && !e.altKey) {
      cmdInput.focus(); // keep typing: the character lands in the input
    }
  }));
  /* Once, shortly after load: type a command so it's clear the bar is live.
     Any input from the visitor stops it at once. */
  function demoCommand() {
    const word = 'bots';
    const stopOn = ['pointerdown', 'keydown', 'wheel', 'touchstart'];
    let timer = 0;
    let typed = 0;
    const stop = () => {
      clearTimeout(timer);
      stopOn.forEach((ev) => window.removeEventListener(ev, stop, true));
      window.removeEventListener('scroll', stop);
      cmdInput.removeEventListener('focus', stop);
      if (demoing) { demoing = false; cmdInput.value = ''; filterCommands(); }
    };
    const erase = () => {
      cmdInput.value = cmdInput.value.slice(0, -1);
      filterCommands();
      if (cmdInput.value) timer = setTimeout(erase, 55);
      else stop();
    };
    const type = () => {
      if (window.scrollY > 40 || document.hidden) { stop(); return; }
      demoing = true;
      cmdInput.value = word.slice(0, ++typed);
      filterCommands();
      timer = typed < word.length ? setTimeout(type, 120) : setTimeout(erase, 1500);
    };
    stopOn.forEach((ev) => window.addEventListener(ev, stop, true));
    window.addEventListener('scroll', stop, { passive: true });
    cmdInput.addEventListener('focus', stop);
    timer = setTimeout(type, 1600);
  }
  if (!reduceMotion.matches && !cmdInput.value) demoCommand();

  /* "/" from anywhere on the page jumps to the command bar. */
  document.addEventListener('keydown', (e) => {
    if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.target.closest('input, textarea, [contenteditable]')) return;
    e.preventDefault();
    setMenu(false);
    cmdInput.focus();
  });

  /* ---------- Hero stripes ---------- */
  /* The banner's diagonal bars, drifting. Drawn at half resolution with plain
     rectangles so it stays cheap; paused when the hero is off screen. */
  const canvas = $('#stripes');
  const hero = $('.hero');
  const ctx = canvas.getContext('2d');
  const ANGLE = (-32 * Math.PI) / 180;
  const SIN = Math.sin(ANGLE);
  const COS = Math.cos(ANGLE);
  const PERIOD = 520;
  const SCALE = 0.5;
  const BANDS = [{ y: 0, h: 56 }, { y: 122, h: 24 }, { y: 196, h: 80 }, { y: 334, h: 32 }, { y: 412, h: 58 }];
  const field = { w: 0, h: 0, raf: 0, glow: 0, over: false, px: 0, py: 0, seen: true };

  function drawField(t) {
    const { w, h } = field;
    const span = Math.hypot(w, h) + PERIOD;
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.rotate(ANGLE);

    const paint = ctx.createLinearGradient(-span / 2, 0, span / 2, 0);
    paint.addColorStop(0, '#34e3ff');
    paint.addColorStop(0.36, '#1f66ff');
    paint.addColorStop(0.7, '#0c2ea6');
    paint.addColorStop(1, '#1f66ff');
    ctx.fillStyle = paint;

    field.glow += ((field.over ? 1 : 0) - field.glow) * 0.06;
    const pointer = -(field.px - w / 2) * SIN + (field.py - h / 2) * COS;
    const drift = (t * 0.014) % PERIOD;

    for (let base = -span / 2 - PERIOD; base < span / 2; base += PERIOD) {
      BANDS.forEach((band, i) => {
        const y = base + band.y + drift;
        const near = field.glow * Math.max(0, 1 - Math.abs(y + band.h / 2 - pointer) / 170) ** 2;
        const breathe = 0.5 + 0.5 * Math.sin(t * 0.0006 + i * 1.7);
        const alpha = Math.min(1, 0.4 + breathe * 0.2 + near * 0.4);
        ctx.globalAlpha = alpha * 0.1;
        ctx.fillRect(-span / 2, y - 22, span, band.h + 44);
        ctx.globalAlpha = alpha * 0.18;
        ctx.fillRect(-span / 2, y - 9, span, band.h + 18);
        ctx.globalAlpha = alpha;
        ctx.fillRect(-span / 2, y, span, band.h);
      });
    }
    ctx.restore();
  }

  function loop(t) {
    drawField(t);
    field.raf = requestAnimationFrame(loop);
  }
  function syncField() {
    const run = field.seen && !document.hidden && !reduceMotion.matches;
    if (run && !field.raf) field.raf = requestAnimationFrame(loop);
    if (!run && field.raf) { cancelAnimationFrame(field.raf); field.raf = 0; }
  }
  function sizeField() {
    const r = hero.getBoundingClientRect();
    field.w = r.width;
    field.h = r.height;
    canvas.width = Math.round(r.width * SCALE);
    canvas.height = Math.round(r.height * SCALE);
    ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
    if (!field.raf) drawField(0);
  }

  sizeField();
  if ('ResizeObserver' in window) new ResizeObserver(sizeField).observe(hero);
  else window.addEventListener('resize', sizeField);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => { field.seen = entry.isIntersecting; syncField(); }, { rootMargin: '-90px 0px 0px 0px' }).observe(hero);
  }
  document.addEventListener('visibilitychange', syncField);
  reduceMotion.addEventListener('change', syncField);
  hero.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return;
    const r = hero.getBoundingClientRect();
    field.px = e.clientX - r.left;
    field.py = e.clientY - r.top;
    field.over = true;
  });
  hero.addEventListener('pointerleave', () => { field.over = false; });
  syncField();

  /* ---------- Scroll: nav state, stripe bands, walkthrough ---------- */
  const sweeps = $$('[data-sweep]');
  const tour = $('#tour');
  const rail = $('.layers__rail i');
  const steps = $$('.tour__steps > li');
  let queued = false;

  function onScroll() {
    queued = false;
    const vh = window.innerHeight;
    nav.classList.toggle('is-stuck', window.scrollY > 8);
    nav.style.setProperty('--read', clamp(window.scrollY / Math.max(1, root.scrollHeight - vh)).toFixed(4));

    /* 1. Stripe bands: --t goes 0 to 1 while a band crosses the viewport. */
    if (!reduceMotion.matches) {
      for (const el of sweeps) {
        const r = el.getBoundingClientRect();
        if (r.bottom < -80 || r.top > vh + 80) continue;
        el.style.setProperty('--t', clamp((vh - r.top) / (vh + r.height)).toFixed(4));
      }
    }

    /* 2. Walkthrough: which step sits on the reading line, and how far the
       rail has filled. On narrow screens the figure is pinned under the nav,
       so the line is measured from below it. */
    const figure = tour.firstElementChild.getBoundingClientRect();
    const pinnedTop = figure.width > tour.clientWidth * 0.9;
    const line = pinnedTop ? figure.bottom + (vh - figure.bottom) * 0.42 : vh * 0.5;
    let step = 0;
    let progress = 0;
    steps.forEach((li, i) => {
      const r = li.getBoundingClientRect();
      if (r.top <= line) {
        step = i;
        progress = (i + clamp((line - r.top) / r.height)) / steps.length;
      }
    });
    if (tour.dataset.step !== String(step)) tour.dataset.step = String(step);
    rail.style.setProperty('--p', progress.toFixed(4));
  }
  /* The layers are also buttons: tap one to jump to its step. */
  $$('.layer', tour).forEach((layer, i) => layer.addEventListener('click', () => {
    const figure = tour.firstElementChild.getBoundingClientRect();
    const pinnedTop = figure.width > tour.clientWidth * 0.9;
    const offset = pinnedTop ? figure.bottom + 6 : window.innerHeight * 0.32;
    window.scrollTo({ top: window.scrollY + steps[i].getBoundingClientRect().top - offset, behavior: reduceMotion.matches ? 'auto' : 'smooth' });
  }));

  function queueScroll() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(onScroll);
  }
  window.addEventListener('scroll', queueScroll, { passive: true });
  window.addEventListener('resize', queueScroll);
  onScroll();

  /* ---------- Copy buttons ---------- */
  const copyStatus = $('#copy-status');

  async function copyText(text) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (err) { /* fall through to the selection method */ }
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
    document.body.appendChild(area);
    area.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (err) { ok = false; }
    area.remove();
    return ok;
  }

  $$('[data-copy]').forEach((btn) => {
    let timer = 0;
    btn.addEventListener('click', async () => {
      const ok = await copyText(btn.dataset.copy);
      btn.textContent = ok ? 'Copied' : 'Copy failed';
      btn.classList.toggle('is-done', ok);
      copyStatus.textContent = ok
        ? `${btn.dataset.copyName} copied to clipboard.`
        : `Could not copy. The ${btn.dataset.copyName} is ${btn.dataset.copy}.`;
      clearTimeout(timer);
      timer = setTimeout(() => {
        btn.textContent = btn.dataset.idle;
        btn.classList.remove('is-done');
      }, 2200);
    });
  });

  /* ---------- Email form ---------- */
  /* Disabled until the form's data-endpoint holds a form-to-email URL. */
  const form = $('#contact-form');
  const endpoint = (form.dataset.endpoint || '').trim();
  const formStatus = $('#form-status');
  const submit = $('#form-submit');

  if (!endpoint) {
    form.addEventListener('submit', (e) => e.preventDefault());
  } else {
    $('#form-fields').disabled = false;
    $('#form-chip').hidden = true;
    $('#form-note').textContent = 'Goes to my email. Discord is still the faster way to reach me.';
    submit.textContent = 'Send message';

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      formStatus.className = 'form__status';
      if (!form.checkValidity()) {
        formStatus.classList.add('is-error');
        formStatus.textContent = 'Fill in your name, a way to reach you and a message.';
        const bad = $(':invalid', $('#form-fields'));
        if (bad) bad.focus();
        return;
      }
      submit.disabled = true;
      submit.textContent = 'Sending';
      try {
        const res = await fetch(endpoint, { method: 'POST', headers: { Accept: 'application/json' }, body: new FormData(form) });
        if (!res.ok) throw new Error(String(res.status));
        form.reset();
        formStatus.classList.add('is-ok');
        formStatus.textContent = 'Message sent.';
      } catch (err) {
        formStatus.classList.add('is-error');
        formStatus.textContent = 'The message was not sent. Try again, or message me on Discord.';
      }
      submit.disabled = false;
      submit.textContent = 'Send message';
    });
  }
})();
