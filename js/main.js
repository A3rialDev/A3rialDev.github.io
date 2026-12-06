(() => {
  'use strict';

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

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

  const onScroll = () => nav.classList.toggle('is-stuck', window.scrollY > 8);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Highlight the link of the section that crosses the upper part of the viewport.
  const byId = new Map(links.map((a) => [a.getAttribute('href').slice(1), a]));
  const spy = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      links.forEach((a) => a.classList.remove('is-active'));
      byId.get(entry.target.id)?.classList.add('is-active');
    }
  }, { rootMargin: '-30% 0px -65% 0px' });
  $$('main section[id]').forEach((s) => spy.observe(s));

  /* ---------- Scroll reveal ---------- */
  const revealEls = $$('.reveal');
  if (reduceMotion.matches || !('IntersectionObserver' in window)) {
    revealEls.forEach((el) => el.classList.add('is-in'));
  } else {
    const io = new IntersectionObserver((entries) => {
      // Stagger siblings that enter together.
      entries.filter((e) => e.isIntersecting).forEach((entry, i) => {
        entry.target.style.setProperty('--d', `${i * 70}ms`);
        entry.target.classList.add('is-in');
        io.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    revealEls.forEach((el) => io.observe(el));

    // A jump (anchor link, End key) can pass elements without them ever
    // intersecting. Anything already above the viewport is shown outright.
    let pending = false;
    window.addEventListener('scroll', () => {
      if (pending) return;
      pending = true;
      requestAnimationFrame(() => {
        pending = false;
        for (const el of revealEls) {
          if (!el.classList.contains('is-in') && el.getBoundingClientRect().bottom < 0) {
            el.classList.add('is-in');
            io.unobserve(el);
          }
        }
      });
    }, { passive: true });
  }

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
      const step = e.key === 'ArrowRight' ? 1 : -1;
      selectTab(tabs[(i + step + tabs.length) % tabs.length], true);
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

  /* ---------- Cards: pointer-follow highlight ---------- */
  $$('.part').forEach((card) => {
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${e.clientX - r.left}px`);
      card.style.setProperty('--my', `${e.clientY - r.top}px`);
    });
  });

  /* ---------- Copy Discord ID ---------- */
  const copyBtn = $('#copy-id');
  const copyLabel = $('#copy-label');
  const copyIcon = $('#copy-icon');
  const copyStatus = $('#copy-status');
  const discordId = $('#discord-id').textContent.trim();
  let copyTimer;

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

  copyBtn.addEventListener('click', async () => {
    clearTimeout(copyTimer);
    try {
      await copyText(discordId);
      copyBtn.classList.add('is-done');
      copyLabel.textContent = 'Copied';
      copyIcon.setAttribute('href', 'assets/icons.svg#check');
      copyStatus.textContent = 'Discord ID copied to clipboard.';
    } catch {
      // Select the ID so it can be copied by hand.
      const range = document.createRange();
      range.selectNodeContents($('#discord-id'));
      const sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(range);
      copyLabel.textContent = 'Press Ctrl+C';
      copyStatus.textContent = 'Copying is blocked. The ID is selected; press Ctrl+C.';
    }
    copyTimer = setTimeout(() => {
      copyBtn.classList.remove('is-done');
      copyLabel.textContent = 'Copy ID';
      copyIcon.setAttribute('href', 'assets/icons.svg#copy');
      copyStatus.textContent = '';
    }, 2200);
  });

  /* ---------- Hero: dot field ---------- */
  // A grid of dots. A slow wave passes through it, and dots near the pointer
  // brighten and lean away. Drawn only while the hero is on screen.
  const canvas = $('#field');
  const ctx = canvas.getContext('2d');
  const GAP = 30;
  const REACH = 190;
  let w = 0, h = 0, dpr = 1, raf = 0, visible = true;
  const pointer = { x: -9999, y: -9999, tx: -9999, ty: -9999 };

  const resize = () => {
    const r = canvas.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = r.width; h = r.height;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (reduceMotion.matches) draw(0);
  };

  const draw = (t) => {
    ctx.clearRect(0, 0, w, h);
    pointer.x += (pointer.tx - pointer.x) * 0.12;
    pointer.y += (pointer.ty - pointer.y) * 0.12;
    const time = t * 0.00045;

    for (let y = GAP / 2; y < h; y += GAP) {
      for (let x = GAP / 2; x < w; x += GAP) {
        const wave = Math.sin(x * 0.012 + y * 0.018 - time * 2) * 0.5 + 0.5;
        const dx = x - pointer.x, dy = y - pointer.y;
        const dist = Math.hypot(dx, dy);
        const near = dist < REACH ? (1 - dist / REACH) ** 2 : 0;
        const push = near * 7;
        const px = x + (dist ? (dx / dist) * push : 0);
        const py = y + (dist ? (dy / dist) * push : 0);

        ctx.fillStyle = near > 0.02
          ? `rgba(233,184,114,${0.16 + near * 0.75})`
          : `rgba(255,255,255,${0.05 + wave * 0.11})`;
        ctx.beginPath();
        ctx.arc(px, py, 1 + near * 0.9, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  };

  const loop = (t) => {
    draw(t);
    raf = requestAnimationFrame(loop);
  };
  const start = () => { if (!raf && visible && !document.hidden && !reduceMotion.matches) raf = requestAnimationFrame(loop); };
  const stop = () => { cancelAnimationFrame(raf); raf = 0; };

  const hero = $('.hero');
  hero.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    pointer.tx = e.clientX - r.left;
    pointer.ty = e.clientY - r.top;
  });
  hero.addEventListener('pointerleave', () => { pointer.tx = pointer.ty = -9999; });

  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    visible ? start() : stop();
  }).observe(hero);
  document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
  reduceMotion.addEventListener('change', () => { stop(); reduceMotion.matches ? draw(0) : start(); });
  window.addEventListener('resize', resize);

  resize();
  start();
})();
