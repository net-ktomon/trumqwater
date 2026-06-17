/* ============================================================
   TRUMQ Water 2026 — Motion & Interaction
   ============================================================ */
(function () {
  "use strict";
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const D = window.TRUMQ || {};

  /* ---------- Loader ---------- */
  window.addEventListener("load", () => {
    setTimeout(() => $("#loader")?.classList.add("is-done"), 600);
  });

  /* ---------- Lenis smooth scroll ---------- */
  let lenis = null;
  if (window.Lenis && !reduced) {
    lenis = new Lenis({ duration: 1.15, easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)), smoothWheel: true });
    const raf = (t) => { lenis.raf(t); requestAnimationFrame(raf); };
    requestAnimationFrame(raf);
    if (window.ScrollTrigger) lenis.on("scroll", ScrollTrigger.update);
  }

  /* ---------- Smooth anchor scrolling ---------- */
  $$('a[href^="#"]').forEach((a) => {
    a.addEventListener("click", (e) => {
      const id = a.getAttribute("href");
      if (id.length < 2) return;
      const target = $(id);
      if (!target) return;
      e.preventDefault();
      closeMobileMenu();
      if (lenis) lenis.scrollTo(target, { offset: -80 });
      else target.scrollIntoView({ behavior: "smooth" });
    });
  });

  /* ---------- Nav scroll state ---------- */
  const nav = $("#nav");
  const onScroll = () => nav.classList.toggle("is-scrolled", window.scrollY > 30);
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- Active section indicator ---------- */
  const navLinks = $$(".nav__menu > .nav__link[href^='#']");
  const sections = navLinks.map((l) => $(l.getAttribute("href"))).filter(Boolean);
  const spy = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (en.isIntersecting) {
        const id = "#" + en.target.id;
        navLinks.forEach((l) => l.classList.toggle("is-active", l.getAttribute("href") === id));
      }
    });
  }, { rootMargin: "-45% 0px -50% 0px" });
  sections.forEach((s) => spy.observe(s));

  /* ---------- Mobile menu ---------- */
  const burger = $("#navBurger"), menu = $("#navMenu");
  function closeMobileMenu() {
    burger?.classList.remove("is-open");
    menu?.classList.remove("is-open");
    burger?.setAttribute("aria-expanded", "false");
  }
  burger?.addEventListener("click", () => {
    const open = menu.classList.toggle("is-open");
    burger.classList.toggle("is-open", open);
    burger.setAttribute("aria-expanded", String(open));
  });
  // Mobile submenu accordion
  $$(".nav__toggle").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      if (window.innerWidth > 860) return;
      e.preventDefault();
      btn.closest(".nav__item").classList.toggle("is-expanded");
    });
  });

  /* ---------- Cursor follow light ---------- */
  const cl = $("#cursorLight");
  if (cl && window.matchMedia("(hover: hover)").matches) {
    let cx = 0, cy = 0, tx = 0, ty = 0;
    window.addEventListener("mousemove", (e) => { tx = e.clientX; ty = e.clientY; });
    const lerp = () => {
      cx += (tx - cx) * 0.12; cy += (ty - cy) * 0.12;
      cl.style.transform = `translate(${cx}px, ${cy}px) translate(-50%,-50%)`;
      requestAnimationFrame(lerp);
    };
    lerp();
  }

  /* ---------- Reveal on scroll ---------- */
  const revealObs = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (en.isIntersecting) { en.target.classList.add("is-visible"); revealObs.unobserve(en.target); }
    });
  }, { rootMargin: "0px 0px -8% 0px", threshold: 0.05 });
  $$(".reveal").forEach((el, i) => {
    el.style.transitionDelay = (Math.min(i % 4, 3) * 0.08) + "s";
    revealObs.observe(el);
  });

  /* ---------- Hero cinematic slider ---------- */
  (function heroSlider() {
    const hero = $("#hero");
    const slides = $$(".hslide");
    const dots = $$(".hero__dot");
    if (!hero || slides.length < 2) return;
    const DUR = 6500;            // ms per slide
    const video = $("#heroVideo");
    let cur = 0, timer = null, hovering = false;

    const isDark = (i) => slides[i].classList.contains("hslide--video") || slides[i].classList.contains("hslide--campaign");

    function setProgress(restart) {
      dots.forEach((d, i) => {
        d.classList.toggle("is-active", i === cur);
        const bar = d.querySelector("i");
        if (i === cur && restart) { bar.style.animation = "none"; void bar.offsetWidth; bar.style.animation = ""; }
      });
    }

    function go(next, dir) {
      if (next === cur) return;
      const prev = cur;
      cur = (next + slides.length) % slides.length;
      slides[prev].classList.remove("is-active");
      slides[prev].classList.add("is-prev");
      slides[cur].classList.add("is-active");
      setTimeout(() => slides[prev].classList.remove("is-prev"), 1350);

      hero.classList.toggle("is-dark", isDark(cur));
      hero.style.setProperty("--slide-dur", (DUR / 1000) + "s");
      setProgress(true);

      // video playback only on its slide
      if (video) {
        if (slides[cur].classList.contains("hslide--video")) { video.currentTime = 0; video.play().catch(() => {}); }
        else { video.pause(); }
      }
    }

    function nextSlide() { go(cur + 1, 1); }
    function start() { if (reduced) return; stop(); timer = setInterval(() => { if (!hovering) nextSlide(); }, DUR); }
    function stop() { if (timer) clearInterval(timer); timer = null; }

    dots.forEach((d) => d.addEventListener("click", () => { go(+d.dataset.go); start(); }));
    $("#heroNext")?.addEventListener("click", () => { nextSlide(); start(); });
    $("#heroPrev")?.addEventListener("click", () => { go(cur - 1, -1); start(); });

    hero.addEventListener("mouseenter", () => hovering = true);
    hero.addEventListener("mouseleave", () => hovering = false);

    // swipe on touch
    let sx = 0;
    hero.addEventListener("touchstart", (e) => sx = e.touches[0].clientX, { passive: true });
    hero.addEventListener("touchend", (e) => {
      const dx = e.changedTouches[0].clientX - sx;
      if (Math.abs(dx) > 50) { dx < 0 ? nextSlide() : go(cur - 1, -1); start(); }
    }, { passive: true });

    // pause auto-rotate when hero scrolled out of view
    const io = new IntersectionObserver((ents) => {
      ents.forEach((en) => en.isIntersecting ? start() : stop());
    }, { threshold: 0.25 });
    io.observe(hero);

    // init
    hero.classList.toggle("is-dark", isDark(0));
    hero.style.setProperty("--slide-dur", (DUR / 1000) + "s");
    setProgress(true);
    start();
  })();

  /* ---------- Hero water canvas (interactive ripples) ---------- */
  (function water() {
    const canvas = $("#waterCanvas");
    if (!canvas || reduced) return;
    const ctx = canvas.getContext("2d");
    let w, h, dpr = Math.min(window.devicePixelRatio || 1, 2);
    const ripples = [];
    function resize() {
      const r = canvas.getBoundingClientRect();
      w = r.width; h = r.height;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    window.addEventListener("resize", resize);
    function add(x, y) { ripples.push({ x, y, r: 0, max: 90 + Math.random() * 60, a: 0.5 }); }
    let last = 0;
    canvas.parentElement.addEventListener("pointermove", (e) => {
      const now = performance.now(); if (now - last < 60) return; last = now;
      const r = canvas.getBoundingClientRect();
      add(e.clientX - r.left, e.clientY - r.top);
    });
    function loop() {
      ctx.clearRect(0, 0, w, h);
      for (let i = ripples.length - 1; i >= 0; i--) {
        const rp = ripples[i];
        rp.r += 1.6; rp.a *= 0.97;
        if (rp.a < 0.01 || rp.r > rp.max) { ripples.splice(i, 1); continue; }
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(63,199,245,${rp.a})`;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
      requestAnimationFrame(loop);
    }
    loop();
  })();

  /* ---------- Hero floating particles ---------- */
  (function particles() {
    const box = $("#heroParticles");
    if (!box || reduced) return;
    for (let i = 0; i < 16; i++) {
      const p = document.createElement("span");
      p.className = "particle";
      const size = 4 + Math.random() * 10;
      p.style.width = p.style.height = size + "px";
      p.style.left = Math.random() * 100 + "%";
      p.style.bottom = Math.random() * 40 + "%";
      p.style.animationDuration = (5 + Math.random() * 6) + "s";
      p.style.animationDelay = (Math.random() * 5) + "s";
      box.appendChild(p);
    }
  })();

  /* ---------- Bottle parallax tilt on mouse ---------- */
  (function bottleTilt() {
    const bottle = $("#heroBottle");
    if (!bottle || reduced || !window.matchMedia("(hover: hover)").matches) return;
    const visual = bottle.closest(".hero__visual");
    visual.addEventListener("mousemove", (e) => {
      const r = visual.getBoundingClientRect();
      const dx = (e.clientX - r.left - r.width / 2) / r.width;
      const dy = (e.clientY - r.top - r.height / 2) / r.height;
      bottle.style.transform = `rotateY(${dx * 16}deg) rotateX(${-dy * 12}deg)`;
    });
    visual.addEventListener("mouseleave", () => { bottle.style.transform = ""; });
  })();

  /* ---------- GSAP scroll effects ---------- */
  if (window.gsap && window.ScrollTrigger && !reduced) {
    gsap.registerPlugin(ScrollTrigger);
    // Hero parallax on scroll
    gsap.to(".hero__visual", { yPercent: 18, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });
    gsap.to(".hero__orb--1", { yPercent: 30, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });
    // About center image gentle parallax on scroll
    if ($(".about__hero-img")) {
      gsap.fromTo(".about__hero-img", { yPercent: -6 }, { yPercent: 6, ease: "none", scrollTrigger: { trigger: ".about", start: "top bottom", end: "bottom top", scrub: 1 } });
    }
  }

  /* ---------- Counters ---------- */
  const counters = $$("[data-count]");
  const cObs = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      const el = en.target;
      const target = +el.dataset.count;
      const dur = 1600; const start = performance.now();
      const fmt = (n) => target >= 1000 ? Math.floor(n).toLocaleString() : Math.floor(n);
      const tick = (now) => {
        const p = Math.min((now - start) / dur, 1);
        const eased = 1 - Math.pow(1 - p, 3);
        el.textContent = fmt(target * eased);
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
      cObs.unobserve(el);
    });
  }, { threshold: 0.5 });
  counters.forEach((c) => cObs.observe(c));

  /* ---------- Video play button ---------- */
  const vid = $("#cinematicVideo"), playBtn = $("#videoPlay");
  playBtn?.addEventListener("click", () => {
    vid.play();
    vid.setAttribute("controls", "");
    playBtn.classList.add("is-hidden");
  });

  /* ---------- Branches (interactive Leaflet map) ---------- */
  (function branches() {
    const list = $("#branchList"), mapEl = $("#branchMapLeaflet"), label = $("#branchMapName");
    if (!list || !D.branches) return;

    let map = null;
    const markers = [];

    // build branch cards
    D.branches.forEach((b, i) => {
      const card = document.createElement("article");
      card.className = "branch-card reveal " + (i % 2 ? "reveal--right" : "reveal--left");
      card.dataset.i = i;
      card.innerHTML = `
        <div class="branch-card__name"><i></i>${b.name}</div>
        <div class="branch-card__row"><b>ที่อยู่</b><span>${b.address}</span></div>
        <div class="branch-card__row"><b>โทร</b><span>${b.phone}</span></div>
        <div class="branch-card__row"><b>วันทำการ</b><span>${b.days}</span></div>
        <div class="branch-card__row"><b>เวลา</b><span>${b.hours}</span></div>
        <div class="branch-card__foot">
          <span class="branch-card__tag">${b.service}</span>
          <a class="branch-card__map" href="https://www.google.com/maps/search/?api=1&query=${(b.lat && b.lng) ? b.lat + ',' + b.lng : encodeURIComponent(b.map || b.address)}" target="_blank" rel="noopener" onclick="event.stopPropagation()">เปิดใน Google Maps ↗</a>
        </div>`;
      list.appendChild(card);
      revealObs.observe(card);
      card.addEventListener("click", () => {
        select(i, true);
        if (window.innerWidth <= 1024 && mapEl) mapEl.scrollIntoView({ behavior: "smooth", block: "center" });
      });
    });

    function select(i, fly) {
      const b = D.branches[i];
      $$(".branch-card", list).forEach((c, k) => c.classList.toggle("is-active", k === i));
      markers.forEach((m, k) => { const el = m.getElement(); if (el) el.classList.toggle("is-active", k === i); });
      if (label) label.textContent = "สาขา" + b.name;
      if (map && fly) map.flyTo([b.lat, b.lng], 15, { duration: 1.1 });
      markers[i] && markers[i].openPopup();
    }

    // init Leaflet map
    if (mapEl && window.L) {
      map = L.map(mapEl, { zoomControl: false, scrollWheelZoom: false, attributionControl: true });
      L.tileLayer("https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png", {
        attribution: '&copy; OpenStreetMap &copy; CARTO', subdomains: "abcd", maxZoom: 19
      }).addTo(map);
      L.control.zoom({ position: "topright" }).addTo(map);

      const pinIcon = L.divIcon({
        className: "map-pin",
        html: '<span class="map-pin__pulse"></span><span class="map-pin__dot"></span>',
        iconSize: [28, 28], iconAnchor: [14, 26], popupAnchor: [0, -24]
      });

      const pts = [];
      D.branches.forEach((b, i) => {
        const m = L.marker([b.lat, b.lng], { icon: pinIcon }).addTo(map);
        m.bindPopup(`<strong>สาขา${b.name}</strong><br>${b.address}`, { closeButton: false });
        m.on("click", () => select(i, true));
        markers.push(m);
        pts.push([b.lat, b.lng]);
      });
      map.fitBounds(pts, { padding: [44, 44] });

      const fix = () => map.invalidateSize();
      setTimeout(fix, 350);
      new IntersectionObserver((e) => e.forEach((en) => { if (en.isIntersecting) fix(); }))
        .observe(mapEl);
    }

    // default highlight (overview, no fly)
    $$(".branch-card", list)[0]?.classList.add("is-active");
  })();

  /* ---------- Gallery ---------- */
  (function gallery() {
    const grid = $("#galleryGrid");
    if (!grid || !D.gallery) return;
    D.gallery.forEach((g) => {
      const el = document.createElement("div");
      el.className = "gallery__item reveal";
      const inner = g.img
        ? `<img class="gallery__img" src="${g.img}" alt="${g.name}" loading="lazy" />`
        : `<div class="gallery__inner"><span>${g.name}</span></div>`;
      el.innerHTML = `${inner}<div class="gallery__glass"><span>${g.name}</span><b>${g.tag}</b></div>`;
      grid.appendChild(el);
      revealObs.observe(el);
    });
  })();

  /* ---------- Rewards ---------- */
  (function rewards() {
    const grid = $("#rewardsGrid");
    if (!grid || !D.rewards) return;
    D.rewards.forEach((r, i) => {
      const el = document.createElement("article");
      el.className = "rcard reveal";
      el.style.transitionDelay = (i * 0.08) + "s";
      el.innerHTML = `
        <div class="rcard__media">
          <span class="rcard__pts">${r.pts}</span>
          <span class="rcard__label">${r.label}</span>
        </div>
        <h3 class="rcard__title">${r.title}</h3>
        <p class="rcard__desc">${r.desc}</p>`;
      grid.appendChild(el);
      revealObs.observe(el);
    });

    const all = document.createElement("a");
    all.href = "#";
    all.className = "rcard rcard--all reveal";
    all.style.transitionDelay = (D.rewards.length * 0.08) + "s";
    all.innerHTML = `
      <span class="rcard__arrow"><svg viewBox="0 0 24 24" width="22" height="22"><path d="M5 12h14M13 6l6 6-6 6"/></svg></span>
      <strong>ดูของรางวัลทั้งหมด</strong>
      <span class="rcard__more">มากกว่า 20 รายการ</span>`;
    grid.appendChild(all);
    revealObs.observe(all);
  })();

  /* ---------- Group marquee ---------- */
  (function group() {
    const track = $("#groupTrack");
    if (!track || !D.group) return;
    const make = (name) => { const d = document.createElement("div"); d.className = "group__logo"; d.textContent = name; return d; };
    // duplicate for seamless loop
    [...D.group, ...D.group].forEach((n) => track.appendChild(make(n)));
  })();

})();
