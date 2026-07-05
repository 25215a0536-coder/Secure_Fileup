/* ── Lenis Smooth Scroll ── */
;(function smoothScroll() {
  if (typeof Lenis === "undefined") return;

  var lenis = new Lenis({
    duration: 1.1,
    easing: function (t) { return Math.min(1, 1.001 - Math.pow(2, -10 * t)); },
    orientation: "vertical",
    gestureOrientation: "vertical",
    smoothWheel: true,
    wheelMultiplier: 1,
    touchMultiplier: 1.5,
    infinite: false,
  });

  /* Sync with anchor links */
  document.querySelectorAll('a[href^="#"]').forEach(function (a) {
    a.addEventListener("click", function (e) {
      var target = document.querySelector(a.getAttribute("href"));
      if (target) {
        e.preventDefault();
        lenis.scrollTo(target, { offset: -80, duration: 1.2 });
      }
    });
  });

  /* Stop Lenis when modal is open, resume when closed */
  var demoModal = document.getElementById("demoModal");
  if (demoModal) {
    new MutationObserver(function () {
      if (demoModal.classList.contains("is-open")) lenis.stop();
      else lenis.start();
    }).observe(demoModal, { attributes: true, attributeFilter: ["class"] });
  }

  function raf(time) {
    lenis.raf(time);
    requestAnimationFrame(raf);
  }
  requestAnimationFrame(raf);

  window.__lenis = lenis;
})();

/* ── Feature Slider ── */
;(function slider() {
  const track = document.getElementById("featureSliderTrack");
  const dots  = document.querySelectorAll("#sliderDots .dot");
  if (!track || !dots.length) return;
  const slides = track.querySelectorAll(".metric-slide");
  const total  = slides.length;
  let cur = 0, timer;

  function go(i) {
    cur = ((i % total) + total) % total;
    const h = slides[0].offsetHeight + parseFloat(getComputedStyle(track).gap || 0);
    track.style.transform = "translateY(-" + (cur * h) + "px)";
    slides.forEach(function (s, idx) { s.classList.toggle("is-active", idx === cur); });
    dots.forEach(function (d, idx) { d.classList.toggle("is-active", idx === cur); });
  }

  function auto() { timer = setInterval(function () { go(cur + 1); }, 4000); }
  dots.forEach(function (d) {
    d.addEventListener("click", function () { clearInterval(timer); go(+d.dataset.index); auto(); });
  });
  auto();
})();

/* ── Lottie ── */
;(function lottie() {
  var el = document.getElementById("landingLottie");
  if (!el) return;
  var tries = 0, maxTries = 25;
  function init() {
    if (typeof bodymovin === "undefined") {
      if (++tries < maxTries) return setTimeout(init, 200);
      return;
    }
    bodymovin.loadAnimation({
      container: el,
      renderer: "svg",
      loop: true,
      autoplay: true,
      path: "/assets/landing.json",
    });
  }
  init();
})();

/* ── Sticky Header ── */
;(function sticky() {
  var sentinel = document.getElementById("navTopSentinel");
  var shell    = document.getElementById("stickyHeader");
  if (!sentinel || !shell) return;
  new IntersectionObserver(function (entries) {
    shell.classList.toggle("is-scrolled", !entries[0].isIntersecting);
  }, { threshold: [1] }).observe(sentinel);
})();

/* ── Scroll Reveal (feature cards + other .reveal-card + .graph-wrapper) ── */
;(function reveal() {
  var cards = document.querySelectorAll(".reveal-card, .graph-wrapper");
  if (!cards.length) return;
  var observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) {
        e.target.classList.add("is-visible");
        observer.unobserve(e.target);
      }
    });
  }, { threshold: 0.15, rootMargin: "0px 0px -40px 0px" });
  cards.forEach(function (c) { observer.observe(c); });
})();

/* ── Demo Modal ── */
;(function demo() {
  var overlay  = document.getElementById("demoModal");
  var openBtn  = document.getElementById("tryDemoBtn");
  var closeBtn = document.getElementById("closeDemoModal");
  if (!overlay || !openBtn) return;

  var step1 = document.getElementById("demoStep1");
  var step2 = document.getElementById("demoStep2");
  var step3 = document.getElementById("demoStep3");
  var bar1, bar2, running = false;

  function resetSteps() {
    [step1, step2, step3].forEach(function (s) { s.className = "demo-step"; });
    bar1 = step1.querySelector(".demo-progress-bar");
    bar2 = step2.querySelector(".demo-progress-bar");
    if (bar1) bar1.style.width = "0%";
    if (bar2) bar2.style.width = "0%";
  }

  function open() {
    resetSteps();
    overlay.classList.add("is-open");
    document.body.style.overflow = "hidden";
    if (!running) runDemo();
  }

  function close() {
    overlay.classList.remove("is-open");
    document.body.style.overflow = "";
    running = false;
  }

  function animateBar(bar, duration, cb) {
    var start = null;
    function tick(ts) {
      if (!running) return;
      if (!start) start = ts;
      var pct = Math.min(((ts - start) / duration) * 100, 100);
      bar.style.width = pct + "%";
      if (pct < 100) requestAnimationFrame(tick);
      else if (cb) cb();
    }
    requestAnimationFrame(tick);
  }

  function runDemo() {
    running = true;
    // Step 1
    step1.classList.add("is-active");
    animateBar(bar1, 1200, function () {
      if (!running) return;
      step1.classList.remove("is-active");
      step1.classList.add("is-done");
      // Step 2
      step2.classList.add("is-active");
      animateBar(bar2, 1800, function () {
        if (!running) return;
        step2.classList.remove("is-active");
        step2.classList.add("is-done");
        // Step 3
        step3.classList.add("is-active");
        setTimeout(function () {
          if (!running) return;
          step3.classList.remove("is-active");
          step3.classList.add("is-done");
          running = false;
        }, 600);
      });
    });
  }

  openBtn.addEventListener("click", open);
  closeBtn.addEventListener("click", close);
  overlay.addEventListener("click", function (e) {
    if (e.target === overlay) close();
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && overlay.classList.contains("is-open")) close();
  });
})();