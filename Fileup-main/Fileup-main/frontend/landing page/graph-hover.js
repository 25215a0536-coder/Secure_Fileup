/* ── Security Graph – Interactive Hover System ── */
;(function graphHover() {
  "use strict";

  /* ── DOM refs ── */
  var svg         = document.querySelector(".graph-svg");
  var container   = document.getElementById("securityGraph");
  var tooltip     = document.getElementById("graphTooltip");
  var tipLogo     = document.getElementById("graphTooltipLogo");
  var tipLabel    = document.getElementById("graphTooltipLabel");
  var metricTip   = document.getElementById("graphMetricTip");
  var metricName  = document.getElementById("graphMetricName");
  var metricDesc  = document.getElementById("graphMetricDesc");
  var labelsWrap  = document.getElementById("graphLabels");

  if (!svg || !container || !tooltip) return;

  var groups  = svg.querySelectorAll(".graph-group");
  var guides  = svg.querySelectorAll(".graph-guide");
  var allPts  = svg.querySelectorAll(".graph-pt");
  var labels  = labelsWrap ? labelsWrap.querySelectorAll("span[data-metric]") : [];
  var endLabels = container.querySelectorAll(".graph-endlabel");

  /* ── Data ── */
  var META = {
    fileup:  { logo: "/assets/logo.png",        label: "FileUp" },
    drive:   { logo: "/assets/google_drive.svg", label: "Google Drive" },
    dropbox: { logo: "/assets/Dropbox_logo.svg", label: "Dropbox" }
  };

  var METRIC_NAMES = ["Encryption", "Privacy", "Access Control", "Zero Knowledge", "Data Integrity"];
  var METRIC_DESCS = [
    "AES-256 end-to-end encryption with zero-knowledge architecture",
    "Data privacy controls and compliant data handling policies",
    "Role-based access, MFA, and granular permission management",
    "Server-side zero-knowledge proofs — your keys, your data",
    "Checksum verification and tamper-proof integrity protection"
  ];

  /* SVG x-positions for each metric column */
  var METRIC_X = [60, 185, 310, 435, 560];

  /* ────────────────────────────────────
     Helpers – Platform (line) hover
     ──────────────────────────────────── */
  function showTooltip(lineKey, clientX, clientY) {
    var info = META[lineKey];
    if (!info) return;
    tipLogo.src  = info.logo;
    tipLogo.alt  = lineKey;
    tipLabel.textContent = info.label;

    var rect = container.getBoundingClientRect();
    var x = clientX - rect.left;
    var y = clientY - rect.top;

    /* clamp inside container */
    var tw = 140;
    if (x + tw > rect.width) x = rect.width - tw;
    if (x < 0) x = 0;

    tooltip.style.left = x + "px";
    tooltip.style.top  = (y - 50) + "px";
    tooltip.classList.add("is-visible");
  }
  function hideTooltip() { tooltip.classList.remove("is-visible"); }

  function setLineHover(group) {
    svg.classList.add("has-hover");
    container.classList.add("has-line-hover");
    groups.forEach(function (g) { g.classList.remove("is-hovered"); });
    if (group) group.classList.add("is-hovered");

    /* match end-of-line label */
    var key = group ? group.getAttribute("data-line") : null;
    endLabels.forEach(function (el) {
      el.classList.toggle("is-hovered", el.getAttribute("data-line") === key);
    });
  }
  function clearLineHover() {
    svg.classList.remove("has-hover");
    container.classList.remove("has-line-hover");
    groups.forEach(function (g) { g.classList.remove("is-hovered"); });
    endLabels.forEach(function (el) { el.classList.remove("is-hovered"); });
    hideTooltip();
  }

  /* ────────────────────────────────────
     Helpers – Metric column hover
     ──────────────────────────────────── */
  function activateMetric(idx) {
    /* Show corresponding vertical guide */
    guides.forEach(function (g) {
      g.classList.toggle("is-visible", g.getAttribute("data-guide") === String(idx));
    });

    /* Highlight data points in that column */
    allPts.forEach(function (pt) {
      pt.classList.toggle("is-metric-active", pt.getAttribute("data-metric") === String(idx));
    });

    /* Highlight label */
    labels.forEach(function (l) {
      l.classList.toggle("is-active", l.getAttribute("data-metric") === String(idx));
    });

    /* Update metric tooltip */
    if (metricTip && metricName && metricDesc) {
      metricName.textContent = METRIC_NAMES[idx] || "";
      metricDesc.textContent = METRIC_DESCS[idx] || "";
      metricTip.classList.add("is-visible");
    }
  }
  function deactivateMetric() {
    guides.forEach(function (g) { g.classList.remove("is-visible"); });
    allPts.forEach(function (pt) { pt.classList.remove("is-metric-active"); });
    labels.forEach(function (l) { l.classList.remove("is-active"); });
    if (metricTip) metricTip.classList.remove("is-visible");
  }

  /* ────────────────────────────────────
     Desktop – pointer events on lines
     ──────────────────────────────────── */
  groups.forEach(function (group) {
    var lineKey = group.getAttribute("data-line");

    group.addEventListener("pointerenter", function () {
      deactivateMetric();
      setLineHover(group);
    });
    group.addEventListener("pointermove", function (e) {
      showTooltip(lineKey, e.clientX, e.clientY);
    });
    group.addEventListener("pointerleave", function () {
      clearLineHover();
    });
  });

  /* ── End-of-line labels can also trigger line hover ── */
  endLabels.forEach(function (el) {
    var lineKey = el.getAttribute("data-line");
    el.addEventListener("pointerenter", function () {
      deactivateMetric();
      var group = svg.querySelector('.graph-group[data-line="' + lineKey + '"]');
      if (group) setLineHover(group);
    });
    el.addEventListener("pointerleave", function () {
      clearLineHover();
    });
  });

  /* ────────────────────────────────────
     Desktop – pointer events on metric labels
     ──────────────────────────────────── */
  labels.forEach(function (label) {
    var idx = parseInt(label.getAttribute("data-metric"), 10);
    label.addEventListener("pointerenter", function () {
      clearLineHover();
      activateMetric(idx);
    });
    label.addEventListener("pointerleave", function () {
      deactivateMetric();
    });
  });

  /* ────────────────────────────────────
     Mobile – tap to toggle
     ──────────────────────────────────── */
  var activeLineKey = null;
  var activeMetricIdx = null;

  svg.addEventListener("pointerdown", function (e) {
    var group = e.target.closest(".graph-group");
    if (!group) {
      clearLineHover();
      activeLineKey = null;
      return;
    }

    var lineKey = group.getAttribute("data-line");
    deactivateMetric();
    activeMetricIdx = null;

    if (activeLineKey === lineKey) {
      clearLineHover();
      activeLineKey = null;
    } else {
      activeLineKey = lineKey;
      setLineHover(group);

      /* Place tooltip at line midpoint */
      var hitPath = group.querySelector(".graph-hit");
      if (hitPath) {
        var mid = hitPath.getTotalLength() / 2;
        var pt  = hitPath.getPointAtLength(mid);
        var ctm = svg.getScreenCTM();
        if (ctm) showTooltip(lineKey, pt.x * ctm.a + ctm.e, pt.y * ctm.d + ctm.f);
      }
    }
  });

  /* Metric label tap on mobile */
  if (labelsWrap) {
    labelsWrap.addEventListener("pointerdown", function (e) {
      var span = e.target.closest("span[data-metric]");
      if (!span) return;
      e.stopPropagation();

      var idx = parseInt(span.getAttribute("data-metric"), 10);
      clearLineHover();
      activeLineKey = null;

      if (activeMetricIdx === idx) {
        deactivateMetric();
        activeMetricIdx = null;
      } else {
        activeMetricIdx = idx;
        activateMetric(idx);
      }
    });
  }

  /* Dismiss everything on outside tap */
  document.addEventListener("pointerdown", function (e) {
    if (!container.contains(e.target)) {
      clearLineHover();
      deactivateMetric();
      activeLineKey = null;
      activeMetricIdx = null;
    }
  });

  /* ────────────────────────────────────
     Position end-of-line labels
     ──────────────────────────────────── */
  function positionEndLabels() {
    var svgEl = container.querySelector(".graph-svg");
    if (!svgEl) return;
    var svgRect = svgEl.getBoundingClientRect();
    var contRect = container.getBoundingClientRect();
    if (svgRect.width === 0) return;

    /* Scale factor: SVG viewBox width = 600 */
    var scale = svgRect.width / 600;

    /* End-point SVG coords for each line */
    var endpoints = {
      fileup:  { x: 560, y: 42 },
      drive:   { x: 560, y: 148 },
      dropbox: { x: 560, y: 188 }
    };

    endLabels.forEach(function (el) {
      var key = el.getAttribute("data-line");
      var ep  = endpoints[key];
      if (!ep) return;

      var px = (svgRect.left - contRect.left) + ep.x * scale;
      var py = (svgRect.top  - contRect.top)  + ep.y * scale;

      el.style.left = (px + 12 * scale) + "px";
      el.style.top  = (py - 12) + "px";
    });
  }

  /* Run after draw animation completes */
  setTimeout(positionEndLabels, 200);
  window.addEventListener("resize", positionEndLabels);

  /* Re-position after scroll-reveal makes the wrapper visible */
  var observer = new MutationObserver(function () {
    var wrapper = container.closest(".graph-wrapper");
    if (wrapper && wrapper.classList.contains("is-visible")) {
      setTimeout(positionEndLabels, 100);
      observer.disconnect();
    }
  });
  var wrapper = container.closest(".graph-wrapper");
  if (wrapper) observer.observe(wrapper, { attributes: true, attributeFilter: ["class"] });
})();
