document.addEventListener('DOMContentLoaded', () => {
  // Hero carousel: shows one [data-carousel-slide] at a time and drives the
  // progress track under it. Each card holds for INTERVAL ms while the line
  // fills from its point toward the next; points stay orange once reached.
  // After the last card the track resets to white and the loop restarts.
  // Pauses while the pointer or keyboard focus is inside; with reduced motion
  // nothing auto-advances and the points just act as buttons.
  document.querySelectorAll('[data-carousel]').forEach((carousel) => {
    const INTERVAL = 6000;
    const slides = [...carousel.querySelectorAll('[data-carousel-slide]')];
    const points = [...carousel.querySelectorAll('[data-carousel-dot]')];
    const fill = carousel.querySelector('[data-carousel-fill]');
    if (slides.length < 2) return;
    const last = slides.length - 1;
    let current = 0;
    let elapsed = 0;

    const render = () => {
      const progress = Math.min(current + elapsed / INTERVAL, last) / last;
      if (fill) fill.style.width = `${progress * 100}%`;
    };

    const show = (index) => {
      current = index;
      elapsed = 0;
      slides.forEach((slide, i) => {
        const active = i === current;
        slide.classList.toggle('is-active', active);
        slide.setAttribute('aria-hidden', active ? 'false' : 'true');
        slide.inert = !active;
      });
      points.forEach((point, i) => {
        point.classList.toggle('is-reached', i <= current);
        point.setAttribute('aria-current', i === current ? 'true' : 'false');
      });
      render();
    };

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let paused = false;
    let lastTick = null;
    const tick = (now) => {
      if (lastTick !== null && !paused) {
        elapsed += now - lastTick;
        if (elapsed >= INTERVAL) {
          show(current < last ? current + 1 : 0);
        } else {
          render();
        }
      }
      lastTick = now;
      requestAnimationFrame(tick);
    };

    points.forEach((point, i) => point.addEventListener('click', () => show(i)));
    carousel.addEventListener('mouseenter', () => { paused = true; });
    carousel.addEventListener('mouseleave', () => { paused = false; });
    carousel.addEventListener('focusin', () => { paused = true; });
    carousel.addEventListener('focusout', () => { paused = false; });

    show(0);
    if (!reduceMotion) requestAnimationFrame(tick);
  });

  // Expandable table rows (sample-table--expandable): each ".sample-row" is
  // immediately followed by its own ".detail-row" — the pair is duplicated
  // together to add rows, so the detail row is found structurally (next
  // sibling) rather than by a hand-authored id, keeping the pair self-contained.
  // Only one row per table may be expanded at a time — opening one closes
  // whichever else was open.
  document.querySelectorAll('.sample-table--expandable').forEach((table) => {
    const closers = [];

    table.querySelectorAll('.row-expand-btn').forEach((btn, index) => {
      const sampleRow = btn.closest('.sample-row');
      const detailRow = sampleRow && sampleRow.nextElementSibling;
      if (!detailRow || !detailRow.classList.contains('detail-row')) return;

      detailRow.id = detailRow.id || `detail-row-${index}`;
      btn.setAttribute('aria-controls', detailRow.id);

      const close = () => {
        btn.setAttribute('aria-expanded', 'false');
        detailRow.hidden = true;
        sampleRow.classList.remove('is-expanded');
        detailRow.classList.remove('is-expanded');
      };
      const open = () => {
        closers.forEach((otherClose) => { if (otherClose !== close) otherClose(); });
        btn.setAttribute('aria-expanded', 'true');
        detailRow.hidden = false;
        sampleRow.classList.add('is-expanded');
        detailRow.classList.add('is-expanded');
      };
      closers.push(close);

      btn.addEventListener('click', () => {
        const isExpanded = btn.getAttribute('aria-expanded') === 'true';
        isExpanded ? close() : open();
      });
    });
  });

  // Pricing: Monthly / Yearly toggle swaps which .pricing-amount-variant is
  // shown and highlights the matching toggle button. The toggle sits outside
  // the individual pricing cards (one toggle drives every card in the
  // section), so it's scoped to the whole .pricing-section rather than a
  // single .pricing-card. Cards without a toggle-driven price (e.g. "Custom
  // pricing" cards) simply have no [data-pricing-amount] to match.
  document.querySelectorAll('[data-pricing-toggle]').forEach((toggle) => {
    const scope = toggle.closest('.pricing-section') || document;
    const amounts = scope.querySelectorAll('[data-pricing-amount] .pricing-amount-variant');

    toggle.querySelectorAll('.pricing-toggle-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const period = btn.dataset.period;

        toggle.querySelectorAll('.pricing-toggle-btn').forEach((b) => {
          b.classList.toggle('is-active', b === btn);
        });
        amounts.forEach((amount) => {
          amount.hidden = amount.dataset.period !== period;
        });
      });
    });
  });

  // Pricing audience tabs: switch <main data-audience> so CSS can hide the
  // sections/rows that don't apply (anything with .audience-leadgen is hidden
  // for business development & partner teams).
  document.querySelectorAll('[data-audience-tabs]').forEach((tabs) => {
    const main = tabs.closest('main');
    if (!main) return;
    tabs.querySelectorAll('.audience-tab').forEach((tab) => {
      tab.addEventListener('click', () => {
        main.dataset.audience = tab.dataset.audience;
        tabs.querySelectorAll('.audience-tab').forEach((t) => {
          const on = t === tab;
          t.classList.toggle('is-active', on);
          t.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
      });
    });
  });

  // Pricing "qualified opportunities per month" slider: maps range index to label.
  document.querySelectorAll('[data-opps-slider]').forEach((slider) => {
    const range = slider.querySelector('[data-opps-range]');
    const output = slider.querySelector('[data-opps-value]');
    const ticks = slider.querySelectorAll('.opps-slider-ticks span');
    if (!range || !output) return;
    const labels = Array.from(ticks, (t) => t.textContent);
    const update = () => {
      const i = Number(range.value);
      output.textContent = labels[i];
      range.setAttribute('aria-valuetext', labels[i]);
      range.style.setProperty('--fill', `${(i / (labels.length - 1)) * 100}%`);
      ticks.forEach((t, j) => t.classList.toggle('is-active', j === i));
      // Plan cards list the slider stops they match in data-highlight-stops
      // (e.g. "0" = I want to try first, "1,2,3" = 1-3 / 4-6 / 7-10).
      document.querySelectorAll('[data-highlight-stops]').forEach((card) => {
        const stops = card.dataset.highlightStops.split(',').map(Number);
        card.classList.toggle('is-highlighted', stops.includes(i));
      });
      // Tiered cards (data-opps-tiers, keyed by slider label) swap their promise,
      // price and facility count. "I want to try first" has no tier,
      // so the card falls back to data-opps-default-tier.
      document.querySelectorAll('[data-opps-tiers]').forEach((card) => {
        const tiers = JSON.parse(card.dataset.oppsTiers);
        const key = tiers[labels[i]] ? labels[i] : card.dataset.oppsDefaultTier;
        const tier = tiers[key];
        if (!tier) return;
        card.querySelectorAll('[data-opps-promise]').forEach((el) => {
          el.textContent = `${key} qualified ${key === '1' ? 'opportunity' : 'opportunities'}/month`;
        });
        card.querySelectorAll('[data-opps-price]').forEach((el) => { el.textContent = tier.price; });
        card.querySelectorAll('[data-opps-facilities]').forEach((el) => { el.textContent = tier.facilities; });
      });
    };
    range.addEventListener('input', update);
    update();
  });

  // Header "Solutions" dropdown: toggles on click, closes on outside click or Escape.
  document.querySelectorAll('.nav-dropdown').forEach((dropdown) => {
    const trigger = dropdown.querySelector('.nav-dropdown-trigger');
    const menu = dropdown.querySelector('.nav-dropdown-menu');
    if (!trigger || !menu) return;

    const close = () => {
      trigger.setAttribute('aria-expanded', 'false');
      menu.hidden = true;
    };
    const open = () => {
      trigger.setAttribute('aria-expanded', 'true');
      menu.hidden = false;
    };

    trigger.addEventListener('click', (e) => {
      e.stopPropagation();
      const isOpen = trigger.getAttribute('aria-expanded') === 'true';
      isOpen ? close() : open();
    });

    document.addEventListener('click', (e) => {
      if (!dropdown.contains(e.target)) close();
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') close();
    });
  });

  // Mobile hamburger menu: toggles on click, closes on outside click,
  // Escape, or navigating away via a menu link.
  document.querySelectorAll('.site-header').forEach((header) => {
    const trigger = header.querySelector('.mobile-menu-trigger');
    const menu = header.querySelector('.mobile-nav');
    if (!trigger || !menu) return;

    const close = () => {
      trigger.setAttribute('aria-expanded', 'false');
      menu.hidden = true;
    };
    const open = () => {
      trigger.setAttribute('aria-expanded', 'true');
      menu.hidden = false;
    };

    trigger.addEventListener('click', (e) => {
      e.stopPropagation();
      const isOpen = trigger.getAttribute('aria-expanded') === 'true';
      isOpen ? close() : open();
    });

    menu.querySelectorAll('a').forEach((link) => link.addEventListener('click', close));

    document.addEventListener('click', (e) => {
      if (!header.contains(e.target)) close();
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') close();
    });
  });

  // Mobile nav accordions (Solutions / Product): each trigger button shows
  // or hides its own sibling panel. Independent of one another — opening
  // one doesn't close the others.
  document.querySelectorAll('.mobile-nav-section-trigger').forEach((btn) => {
    const panel = document.getElementById(btn.getAttribute('aria-controls'));
    if (!panel) return;

    btn.addEventListener('click', () => {
      const isOpen = btn.getAttribute('aria-expanded') === 'true';
      btn.setAttribute('aria-expanded', String(!isOpen));
      panel.hidden = isOpen;
    });
  });

  // FAQ accordions: only one question per list may be open at a time —
  // opening one closes whichever else was open.
  document.querySelectorAll('[data-faq-list]').forEach((list) => {
    const closers = [];

    list.querySelectorAll('.faq-question').forEach((btn) => {
      const panel = document.getElementById(btn.getAttribute('aria-controls'));
      if (!panel) return;

      const close = () => {
        btn.setAttribute('aria-expanded', 'false');
        panel.hidden = true;
      };
      const open = () => {
        closers.forEach((otherClose) => { if (otherClose !== close) otherClose(); });
        btn.setAttribute('aria-expanded', 'true');
        panel.hidden = false;
      };
      closers.push(close);

      btn.addEventListener('click', () => {
        const isOpen = btn.getAttribute('aria-expanded') === 'true';
        isOpen ? close() : open();
      });
    });
  });

  // Hero badge-pill: tapping it opens a small overlay with the two persona
  // cards. The trigger itself is hidden via CSS on every breakpoint now
  // (was mobile-only), so this is effectively dormant — left wired in case
  // the trigger is reinstated later. The overlay is also hidden via CSS
  // above the mobile breakpoint as a second guard.
  const isMobileLayout = () => window.matchMedia('(max-width: 960px)').matches;
  const badgeTrigger = document.getElementById('hero-badge-trigger');
  const overlay = document.getElementById('persona-overlay');

  if (badgeTrigger && overlay) {
    const closeOverlay = () => { overlay.hidden = true; };
    const openOverlay = () => { overlay.hidden = false; };

    badgeTrigger.addEventListener('click', () => {
      if (!isMobileLayout()) return;
      openOverlay();
    });

    overlay.querySelectorAll('[data-persona-overlay-close]').forEach((el) => {
      el.addEventListener('click', closeOverlay);
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeOverlay();
    });

    window.addEventListener('resize', () => {
      if (!isMobileLayout()) closeOverlay();
    });
  }
});
