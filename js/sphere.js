/* Rotating wireframe sphere in the Project Data Sphere palette.
   Renders into every <canvas data-sphere>. Options via data attributes:
   data-sphere="light" (for white backgrounds) or "dark" (for navy).
   Honors prefers-reduced-motion by drawing a single still frame. */
(function () {
  'use strict';

  var canvases = Array.prototype.slice.call(document.querySelectorAll('canvas[data-sphere]'));
  if (!canvases.length) return;

  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Latitude color stops, north to south: lime, green, teal, blue.
  var STOPS = [[192, 192, 64], [143, 184, 112], [112, 176, 128], [91, 130, 188]];
  function colorAt(t) { // t: 0 (north) .. 1 (south)
    var x = Math.max(0, Math.min(1, t)) * (STOPS.length - 1);
    var i = Math.min(STOPS.length - 2, Math.floor(x)), f = x - i;
    var a = STOPS[i], b = STOPS[i + 1];
    return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
  }

  var TILT = -0.42; // axis tilt in radians
  var cosT = Math.cos(TILT), sinT = Math.sin(TILT);

  // Rotate around Y by `spin`, then tilt around X. Returns [x, y, z].
  function project(lat, lon, spin) {
    var cl = Math.cos(lat);
    var x = cl * Math.cos(lon + spin), y = Math.sin(lat), z = cl * Math.sin(lon + spin);
    var y2 = y * cosT - z * sinT, z2 = y * sinT + z * cosT;
    return [x, y2, z2];
  }

  function setup(canvas) {
    var ctx = canvas.getContext('2d');
    var dark = canvas.getAttribute('data-sphere') === 'dark';
    var state = { w: 0, h: 0, dpr: 1, visible: true };

    function resize() {
      var r = canvas.getBoundingClientRect();
      state.dpr = Math.min(window.devicePixelRatio || 1, 2);
      state.w = r.width; state.h = r.height;
      canvas.width = Math.round(r.width * state.dpr);
      canvas.height = Math.round(r.height * state.dpr);
    }

    function stroke(points, R, cx, cy, latT) {
      for (var i = 1; i < points.length; i++) {
        var p = points[i - 1], q = points[i];
        var depth = (p[2] + q[2]) / 2; // -1 back .. 1 front
        var alpha = depth > 0 ? 0.35 + 0.55 * depth : 0.06 + 0.12 * (1 + depth);
        var c = colorAt(latT == null ? (1 - (p[1] + 1) / 2) : latT);
        ctx.strokeStyle = 'rgba(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ',' + (dark ? alpha : Math.min(1, alpha * 1.3)) + ')';
        ctx.beginPath();
        ctx.moveTo(cx + p[0] * R, cy - p[1] * R);
        ctx.lineTo(cx + q[0] * R, cy - q[1] * R);
        ctx.stroke();
      }
    }

    function draw(spin) {
      var w = state.w, h = state.h, dpr = state.dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      var R = Math.min(w, h) * 0.44, cx = w / 2, cy = h / 2;
      ctx.lineWidth = Math.max(0.8, R / 260);
      ctx.lineCap = 'round';

      // Soft inner glow.
      var g = ctx.createRadialGradient(cx - R * 0.3, cy - R * 0.35, R * 0.1, cx, cy, R);
      g.addColorStop(0, dark ? 'rgba(192,192,64,0.16)' : 'rgba(192,192,64,0.10)');
      g.addColorStop(0.6, dark ? 'rgba(112,176,128,0.08)' : 'rgba(112,176,128,0.05)');
      g.addColorStop(1, 'rgba(91,130,188,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill();

      var STEP = Math.PI / 48, lat, lon, pts;
      // Parallels.
      for (var a = -5; a <= 5; a++) {
        lat = a * Math.PI / 12; pts = [];
        for (lon = 0; lon <= Math.PI * 2 + 1e-6; lon += STEP) pts.push(project(lat, lon, spin));
        stroke(pts, R, cx, cy, 1 - (a + 6) / 12);
      }
      // Meridians.
      for (var m = 0; m < 18; m++) {
        lon = m * Math.PI / 9; pts = [];
        for (lat = -Math.PI / 2; lat <= Math.PI / 2 + 1e-6; lat += STEP) pts.push(project(lat, lon, spin));
        stroke(pts, R, cx, cy, null);
      }
      // Nodes on the front face.
      for (a = -4; a <= 4; a += 2) {
        for (m = 0; m < 18; m += 2) {
          var p = project(a * Math.PI / 12, m * Math.PI / 9 + Math.PI / 18, spin);
          if (p[2] <= 0.05) continue;
          var c = colorAt(1 - (a + 6) / 12);
          ctx.fillStyle = 'rgba(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ',' + (0.5 + 0.5 * p[2]) + ')';
          ctx.beginPath();
          ctx.arc(cx + p[0] * R, cy - p[1] * R, Math.max(1.4, R / 110) * (0.6 + 0.6 * p[2]), 0, Math.PI * 2);
          ctx.fill();
        }
      }
      // Gold orbit ring.
      pts = [];
      for (lon = 0; lon <= Math.PI * 2 + 1e-6; lon += STEP) {
        var x = 1.08 * Math.cos(lon), z = 1.08 * Math.sin(lon), y = 0;
        var yr = y * Math.cos(0.9) - z * Math.sin(0.9), zr = y * Math.sin(0.9) + z * Math.cos(0.9);
        pts.push([x, yr * 0.35, zr]);
      }
      ctx.lineWidth = Math.max(1, R / 200);
      for (var i = 1; i < pts.length; i++) {
        var d = (pts[i][2] + pts[i - 1][2]) / 2;
        ctx.strokeStyle = 'rgba(206,193,99,' + (d < 0 ? 0.55 : 0.18) + ')';
        ctx.beginPath();
        ctx.moveTo(cx + pts[i - 1][0] * R, cy - pts[i - 1][1] * R);
        ctx.lineTo(cx + pts[i][0] * R, cy - pts[i][1] * R);
        ctx.stroke();
      }
    }

    resize();
    window.addEventListener('resize', function () { resize(); if (reduce) draw(0.6); });

    if (reduce) { draw(0.6); return; }

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { state.visible = es[0].isIntersecting; }).observe(canvas);
    }
    var start = null;
    function frame(t) {
      if (start === null) start = t;
      if (state.visible && !document.hidden) draw(0.6 + (t - start) * 0.00018);
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  canvases.forEach(setup);
})();
