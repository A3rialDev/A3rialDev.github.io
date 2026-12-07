(() => {
  'use strict';

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

  document.documentElement.classList.add('js');

  /* ---------- Navigation ---------- */
  const nav = $('#nav');
  const toggle = $('#nav-toggle');
  const links = $$('#nav-links a');

  const setMenu = (open) => {
    nav.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
  };
  toggle.addEventListener('click', () => setMenu(!nav.classList.contains('is-open')));
  links.forEach((a) => a.addEventListener('click', () => setMenu(false)));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && nav.classList.contains('is-open')) {
      setMenu(false);
      toggle.focus();
    }
  });

  // Highlight the link of the section that crosses the upper part of the viewport.
  const byId = new Map(links.map((a) => [a.getAttribute('href').slice(1), a]));
  const spy = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      links.forEach((a) => a.classList.remove('is-active'));
      byId.get(entry.target.id)?.classList.add('is-active');
    }
  }, { rootMargin: '-30% 0px -65% 0px' });
  $$('main > section[id]').forEach((s) => spy.observe(s));

  /* ---------- Scroll: nav state, segmented progress, missed reveals ---------- */
  const progress = $('#progress');
  const SEGMENTS = 32;
  const revealEls = $$('.reveal');
  let revealIO = null;
  let ticking = false;

  const reveal = (el, delay = 0) => {
    el.style.setProperty('--d', `${delay}ms`);
    el.classList.add('is-in');
    revealIO?.unobserve(el);
    // Once the entrance has played, hand the element back to its own transitions.
    setTimeout(() => el.classList.remove('reveal'), 900 + delay);
  };

  const onScroll = () => {
    ticking = false;
    const y = window.scrollY;
    nav.classList.toggle('is-stuck', y > 8);

    const max = document.documentElement.scrollHeight - window.innerHeight;
    const lit = max > 0 ? Math.round(clamp(y / max, 0, 1) * SEGMENTS) : 0;
    progress.style.setProperty('--p', `${(lit / SEGMENTS) * 100}%`);

    // A jump (anchor link, End key) can pass elements without them ever
    // intersecting. Anything already above the viewport is shown outright.
    for (const el of revealEls) {
      if (!el.classList.contains('is-in') && el.getBoundingClientRect().bottom < 0) reveal(el);
    }
  };
  window.addEventListener('scroll', () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(onScroll);
  }, { passive: true });
  window.addEventListener('resize', onScroll);
  onScroll();

  /* ---------- Scroll reveal ---------- */
  if (reduceMotion.matches || !('IntersectionObserver' in window)) {
    revealEls.forEach((el) => el.classList.add('is-in'));
  } else {
    revealIO = new IntersectionObserver((entries) => {
      // Stagger siblings that enter together.
      entries.filter((e) => e.isIntersecting).forEach((entry, i) => reveal(entry.target, i * 70));
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    revealEls.forEach((el) => revealIO.observe(el));
  }

  /* ---------- Hero: wordmark letters ---------- */
  // Each letter gets its own span so CSS can scan them in one after another.
  if (!reduceMotion.matches) {
    let index = 0;
    $$('.wordmark > span').forEach((part) => {
      const text = part.textContent;
      part.textContent = '';
      for (const char of text) {
        const span = document.createElement('span');
        span.className = 'ch';
        span.style.setProperty('--i', index++);
        span.textContent = char;
        part.appendChild(span);
      }
    });
  }

  /* ---------- Hero: typed specialism line ---------- */
  const roleEl = $('#role-text');
  const ROLES = ['Minecraft plugin developer', 'Discord bot developer', 'Website developer'];
  if (!reduceMotion.matches) {
    let role = 0;
    let length = ROLES[0].length;
    let deleting = true;
    const step = () => {
      const word = ROLES[role];
      if (deleting) {
        length -= 1;
        if (length === 0) {
          deleting = false;
          role = (role + 1) % ROLES.length;
        }
      } else {
        length += 1;
        if (length === ROLES[role].length) deleting = true;
      }
      roleEl.textContent = (deleting ? word : ROLES[role]).slice(0, length);
      const pause = deleting && length === ROLES[role].length ? 2200 : deleting ? 26 : 62;
      setTimeout(step, document.hidden ? 1000 : pause);
    };
    setTimeout(step, 3200);
  }

  /* ---------- Hero: portrait tilt ---------- */
  const hero = $('.hero');
  const portrait = $('#portrait');
  const tilt = { rx: 0, ry: 0, tx: 0, ty: 0, raf: 0 };
  const tiltFrame = () => {
    tilt.rx += (tilt.tx - tilt.rx) * 0.1;
    tilt.ry += (tilt.ty - tilt.ry) * 0.1;
    portrait.style.setProperty('--rx', `${tilt.rx.toFixed(2)}deg`);
    portrait.style.setProperty('--ry', `${tilt.ry.toFixed(2)}deg`);
    portrait.style.setProperty('--bx', (-tilt.ry * 0.9).toFixed(2));
    portrait.style.setProperty('--by', (tilt.rx * 0.9).toFixed(2));
    const settled = Math.abs(tilt.tx - tilt.rx) < 0.02 && Math.abs(tilt.ty - tilt.ry) < 0.02;
    tilt.raf = settled ? 0 : requestAnimationFrame(tiltFrame);
  };
  const setTilt = (rx, ry) => {
    tilt.tx = rx; tilt.ty = ry;
    if (!tilt.raf) tilt.raf = requestAnimationFrame(tiltFrame);
  };

  /* ---------- Hero: stripe field ---------- */
  // The banner's diagonal stripes, drawn live: they drift slowly, breathe, and
  // the bands nearest the pointer light up. Drawn only while the hero is visible.
  const canvas = $('#field');
  const ctx = canvas.getContext('2d');
  const ANGLE = (-32 * Math.PI) / 180;
  const SIN = Math.sin(ANGLE), COS = Math.cos(ANGLE);
  const PERIOD = 520;
  const BANDS = [
    { y: 0, h: 56 }, { y: 122, h: 24 }, { y: 196, h: 80 }, { y: 334, h: 32 }, { y: 412, h: 58 },
  ];
  const field = { w: 0, h: 0, raf: 0, visible: true, px: 0, py: 0, active: false, glow: 0 };

  const sizeField = () => {
    const r = canvas.getBoundingClientRect();
    // Half resolution: a quarter of the pixels, and the upscale softens the edges.
    const scale = 0.5;
    field.w = r.width; field.h = r.height;
    canvas.width = Math.max(1, Math.round(r.width * scale));
    canvas.height = Math.max(1, Math.round(r.height * scale));
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    if (!field.raf) drawField(0);
  };

  const drawField = (t) => {
    const { w, h } = field;
    const span = Math.hypot(w, h);
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.rotate(ANGLE);

    const paint = ctx.createLinearGradient(-span / 2, 0, span / 2, 0);
    paint.addColorStop(0, '#22e0ff');
    paint.addColorStop(0.32, '#1f66ff');
    paint.addColorStop(0.68, '#0c2ea6');
    paint.addColorStop(1, '#1f66ff');
    ctx.fillStyle = paint;

    // Pointer position along the axis that runs across the stripes.
    field.glow += ((field.active ? 1 : 0) - field.glow) * 0.08;
    const pointerAcross = -(field.px - w / 2) * SIN + (field.py - h / 2) * COS;
    const drift = (t * 0.014) % PERIOD;

    for (let base = -span / 2 - PERIOD; base < span / 2; base += PERIOD) {
      for (const band of BANDS) {
        const y = base + band.y + drift;
        const centre = y + band.h / 2;
        const near = field.glow * Math.max(0, 1 - Math.abs(centre - pointerAcross) / 170) ** 2;
        const breathe = Math.sin(t * 0.0007 + centre * 0.011) * 0.5 + 0.5;
        const alpha = Math.min(1, 0.32 + breathe * 0.2 + near * 0.5);
        // Two wide, faint passes stand in for a glow; then the band itself.
        ctx.globalAlpha = alpha * (0.1 + near * 0.12);
        ctx.fillRect(-span / 2, y - 22, span, band.h + 44);
        ctx.globalAlpha = alpha * (0.18 + near * 0.14);
        ctx.fillRect(-span / 2, y - 9, span, band.h + 18);
        ctx.globalAlpha = alpha;
        ctx.fillRect(-span / 2, y - near * 3, span, band.h + near * 6);
      }
    }
    ctx.restore();
  };

  const fieldLoop = (t) => {
    drawField(t);
    field.raf = requestAnimationFrame(fieldLoop);
  };
  const startField = () => {
    if (!field.raf && field.visible && !document.hidden && !reduceMotion.matches) field.raf = requestAnimationFrame(fieldLoop);
  };
  const stopField = () => { cancelAnimationFrame(field.raf); field.raf = 0; };

  hero.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    field.px = e.clientX - r.left;
    field.py = e.clientY - r.top;
    field.active = true;

    if (e.pointerType !== 'mouse' || reduceMotion.matches) return;
    const p = portrait.getBoundingClientRect();
    const nx = clamp((e.clientX - (p.left + p.width / 2)) / 520, -1, 1);
    const ny = clamp((e.clientY - (p.top + p.height / 2)) / 420, -1, 1);
    setTilt(-ny * 8, nx * 11);
  });
  hero.addEventListener('pointerleave', () => { field.active = false; setTilt(0, 0); });

  new IntersectionObserver(([entry]) => {
    field.visible = entry.isIntersecting;
    field.visible ? startField() : stopField();
  }).observe(hero);
  document.addEventListener('visibilitychange', () => (document.hidden ? stopField() : startField()));
  reduceMotion.addEventListener('change', () => { stopField(); reduceMotion.matches ? drawField(0) : startField(); });
  window.addEventListener('resize', sizeField);
  sizeField();
  startField();

  /* ---------- Skills ---------- */
  $$('.stack__group').forEach((group) => {
    $$('li', group).forEach((tile, i) => {
      tile.style.setProperty('--i', i);
      if (tile.hasAttribute('data-shipped')) {
        const note = document.createElement('span');
        note.className = 'visually-hidden';
        note.textContent = ' (in the featured project)';
        tile.appendChild(note);
      }
    });
  });

  const stack = $('#stack');
  const shippedToggle = $('#shipped-toggle');
  shippedToggle.addEventListener('click', () => {
    const on = shippedToggle.getAttribute('aria-pressed') !== 'true';
    shippedToggle.setAttribute('aria-pressed', String(on));
    stack.classList.toggle('only-shipped', on);
  });

  /* ---------- Project preview: tabs ---------- */
  const tabs = $$('[role="tab"]');
  const selectTab = (tab, focus = false) => {
    tabs.forEach((t) => {
      const on = t === tab;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      $('#' + t.getAttribute('aria-controls')).hidden = !on;
    });
    if (focus) tab.focus();
  };
  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => selectTab(tab));
    tab.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      e.preventDefault();
      const dir = e.key === 'ArrowRight' ? 1 : -1;
      selectTab(tabs[(i + dir + tabs.length) % tabs.length], true);
    });
  });

  /* ---------- Project preview: architecture notes ---------- */
  const note = $('#arch-note');
  const nodes = $$('#arch .node');
  const showNode = (node) => {
    nodes.forEach((n) => n.classList.toggle('is-on', n === node));
    note.textContent = node.dataset.note;
  };
  nodes.forEach((node) => {
    node.addEventListener('click', () => showNode(node));
    node.addEventListener('focus', () => showNode(node));
    node.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') showNode(node); });
  });

  /* ---------- Project: stats count up once ---------- */
  const stats = $('#stats');
  if (!reduceMotion.matches && 'IntersectionObserver' in window) {
    const counters = $$('[data-count]', stats);
    const statsIO = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      statsIO.disconnect();
      const start = performance.now();
      const DURATION = 1100;
      const tick = (now) => {
        const k = clamp((now - start) / DURATION, 0, 1);
        const eased = 1 - (1 - k) ** 3;
        for (const el of counters) el.textContent = Math.round(Number(el.dataset.count) * eased);
        if (k < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }, { threshold: 0.4 });
    statsIO.observe(stats);
  }

  /* ---------- Cards: pointer-follow highlight ---------- */
  $$('.part').forEach((card) => {
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${e.clientX - r.left}px`);
      card.style.setProperty('--my', `${e.clientY - r.top}px`);
    });
  });

  /* ---------- Copy buttons ---------- */
  const copyStatus = $('#copy-status');

  const copyText = async (text) => {
    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(text);
        return;
      } catch {
        // Permission denied (embedded views, some browsers): try the old way.
      }
    }
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    if (!ok) throw new Error('copy failed');
  };

  $$('[data-copy]').forEach((button) => {
    const label = $('span', button);
    const icon = $('use', button);
    const idle = label.textContent;
    let timer;
    button.addEventListener('click', async () => {
      clearTimeout(timer);
      const { copy: value, copyName: name } = button.dataset;
      try {
        await copyText(value);
        button.classList.add('is-done');
        label.textContent = 'Copied';
        icon?.setAttribute('href', 'assets/icons.svg#check');
        copyStatus.textContent = `${name} copied to clipboard.`;
      } catch {
        label.textContent = 'Copy blocked';
        copyStatus.textContent = `Copying is blocked in this browser. The ${name} is ${value}.`;
      }
      timer = setTimeout(() => {
        button.classList.remove('is-done');
        label.textContent = idle;
        icon?.setAttribute('href', 'assets/icons.svg#copy');
        copyStatus.textContent = '';
      }, 2200);
    });
  });

  /* ---------- Email form ---------- */
  // Disabled until the form's data-endpoint names a service to POST to.
  const form = $('#contact-form');
  const endpoint = form.dataset.endpoint.trim();
  const formStatus = $('#form-status');

  if (!endpoint) {
    form.addEventListener('submit', (e) => e.preventDefault());
  } else {
    $('#form-fields').disabled = false;
    $('#form-chip').hidden = true;
    $('#form-note').textContent = 'Fill this in and it lands in my inbox.';
    $('#form-submit').textContent = 'Send message';

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!form.checkValidity()) {
        form.reportValidity();
        return;
      }
      formStatus.className = 'form__status';
      formStatus.textContent = 'Sending…';
      try {
        const res = await fetch(endpoint, { method: 'POST', headers: { Accept: 'application/json' }, body: new FormData(form) });
        if (!res.ok) throw new Error(String(res.status));
        form.reset();
        formStatus.classList.add('is-ok');
        formStatus.textContent = 'Sent. I will get back to you.';
      } catch {
        formStatus.classList.add('is-error');
        formStatus.textContent = 'That did not send. Message me on Discord instead.';
      }
    });
  }
})();
