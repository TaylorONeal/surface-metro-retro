/* Surface Metro Retro: board core.
 *
 * ES5 ONLY. This file has to run in Internet Explorer 11 on Windows RT 8.1 (a 2012 ARM tablet) as well as in
 * current browsers. No fetch, Promise, arrow functions, template strings, const/let, classes or CSS variables.
 * CI parses every browser file as ES5 (scripts/check-es5.mjs) to keep it that way.
 *
 * How a board works
 *   - A tile type is registered once with Retro.tile(type, spec) and placed any number of times from config.layout.
 *   - Each placed tile gets a ctx: its options, the shared feed, JSON helpers, and freshness tracking.
 *   - A tile can show one face (ctx.show(html)) or several (ctx.faces([html, html])). Several faces make it a
 *     live tile: the core slides to the next face with a Metro "peek", and only one tile moves at a time so the
 *     wall stays calm.
 *   - Freshness: every tile knows when its data arrived. When it ages the tile's corner says so; when it is stale
 *     the tile fades. An old device on flaky Wi-Fi should never show yesterday's numbers with a straight face.
 */
(function (root) {
  'use strict';

  var types = {};

  function extend(target) {
    for (var i = 1; i < arguments.length; i++) {
      var src = arguments[i];
      if (!src) continue;
      for (var k in src) if (Object.prototype.hasOwnProperty.call(src, k)) target[k] = src[k];
    }
    return target;
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }

  // Tile sizes follow the Windows 8.1 Start screen: small 1x1, medium 2x2, wide 4x2, large 4x4.
  // The board grid is in "small tile" units. Names are shortcuts; explicit w/h still work.
  var SIZES = { small: [1, 1], medium: [2, 2], wide: [4, 2], large: [4, 4], tall: [2, 4], strip: [4, 1] };

  function sizeOf(item, cols, rows) {
    var s = SIZES[item.size] || [item.w || 2, item.h || 2];
    return [Math.max(1, Math.min(cols, s[0])), Math.max(1, Math.min(rows, s[1]))];
  }

  // First-fit packing on a cols x rows grid, top to bottom, left to right (Start screen fills in columns of
  // groups, but a wall board reads better row by row). Items with explicit col/row go first. Items that don't
  // fit are skipped and reported, never overlapped. Returns [{index, col, row, w, h}] with 1-based col/row.
  function pack(layout, cols, rows) {
    var taken = [], out = [], skipped = [], r, c, i;
    for (r = 0; r < rows; r++) { taken.push([]); for (c = 0; c < cols; c++) taken[r].push(false); }
    function fits(col, row, w, h) {
      if (col < 0 || row < 0 || col + w > cols || row + h > rows) return false;
      for (var y = row; y < row + h; y++) for (var x = col; x < col + w; x++) if (taken[y][x]) return false;
      return true;
    }
    function mark(col, row, w, h) {
      for (var y = row; y < row + h; y++) for (var x = col; x < col + w; x++) taken[y][x] = true;
    }
    var order = [];
    for (i = 0; i < layout.length; i++) if (layout[i].col && layout[i].row) order.push(i);
    for (i = 0; i < layout.length; i++) if (!(layout[i].col && layout[i].row)) order.push(i);
    for (var n = 0; n < order.length; n++) {
      var idx = order[n], t = layout[idx], wh = sizeOf(t, cols, rows), w = wh[0], h = wh[1], spot = null;
      if (t.col && t.row) { if (fits(t.col - 1, t.row - 1, w, h)) spot = [t.col - 1, t.row - 1]; }
      else for (r = 0; r < rows && !spot; r++) for (c = 0; c < cols && !spot; c++) if (fits(c, r, w, h)) spot = [c, r];
      if (!spot) { skipped.push(idx); continue; }
      mark(spot[0], spot[1], w, h);
      out.push({ index: idx, col: spot[0] + 1, row: spot[1] + 1, w: w, h: h });
    }
    out.sort(function (a, b) { return a.index - b.index; });
    out.skipped = skipped;
    return out;
  }

  // fresh under 1x the tile's fresh window, aging under 3x, stale beyond.
  function freshness(ageMs, freshMs) {
    if (ageMs == null || !(freshMs > 0)) return 'unknown';
    if (ageMs < freshMs) return 'fresh';
    if (ageMs < freshMs * 3) return 'aging';
    return 'stale';
  }

  function ago(ms) {
    var m = Math.round(ms / 60000);
    if (m < 1) return 'just now';
    if (m < 60) return m + ' min ago';
    var h = Math.round(m / 60);
    if (h < 48) return h + ' h ago';
    return Math.round(h / 24) + ' days ago';
  }

  // Days between now and an ISO date (positive = in the past). IE 11 parses full ISO strings with Z or offset.
  function daysSince(iso, now) {
    var t = parseISO(iso);
    if (isNaN(t)) return null;
    return Math.floor(((now || new Date().getTime()) - t) / 86400000);
  }

  // IE 11 rejects "2026-01-05" style date-only strings in some locales and "2026-01-05T09:00" without a zone.
  // Accept both and treat zone-less times as local.
  function parseISO(s) {
    if (!s) return NaN;
    var t = Date.parse(s);
    if (!isNaN(t)) return t;
    var m = /^(\d{4})-(\d\d)-(\d\d)(?:[T ](\d\d):(\d\d)(?::(\d\d))?)?$/.exec(String(s));
    if (!m) return NaN;
    return new Date(+m[1], +m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0), +(m[6] || 0)).getTime();
  }

  // URL fragment params (#device=...&guest=1). The fragment never leaves the device, so a token there is only
  // sent where the page chooses to send it: as a bearer header to your own feed.
  function hashParams(hash) {
    var out = {};
    var parts = (hash || '').replace(/^#/, '').split('&');
    for (var i = 0; i < parts.length; i++) {
      var pair = parts[i];
      if (!pair) continue;
      var eq = pair.indexOf('=');
      var k = decodeURIComponent(eq < 0 ? pair : pair.slice(0, eq));
      out[k] = eq < 0 ? '' : decodeURIComponent(pair.slice(eq + 1));
    }
    return out;
  }

  function getJSON(url, headers, cb) {
    var xhr;
    try { xhr = new XMLHttpRequest(); xhr.open('GET', url, true); } catch (e) { return cb(e); }
    for (var k in headers) if (Object.prototype.hasOwnProperty.call(headers, k)) xhr.setRequestHeader(k, headers[k]);
    xhr.timeout = 20000;
    xhr.onreadystatechange = function () {
      if (xhr.readyState !== 4) return;
      if (xhr.status < 200 || xhr.status >= 300) return cb(new Error(xhr.status ? 'HTTP ' + xhr.status : 'No connection'));
      var data;
      try { data = JSON.parse(xhr.responseText); } catch (e) { return cb(new Error('Not JSON')); }
      cb(null, data);
    };
    xhr.ontimeout = function () { cb(new Error('Timed out')); };
    try { xhr.send(); } catch (e2) { cb(e2); }
  }

  function tile(type, spec) {
    if (!/^[a-z][a-z0-9-]*$/.test(type)) throw new Error('Tile type names are lowercase-with-dashes: ' + type);
    if (!spec || typeof spec.render !== 'function') throw new Error('Tile ' + type + ' needs a render(ctx) function');
    types[type] = spec;
  }

  /* ---------- the shared feed ----------
   * One JSON document feeds every mission-control tile (focus, next, surfacing, blockers, narrative, patterns,
   * growth, missions, people). It comes from, in order:
   *   1. window.RETRO_FEED, set by a feed.js script next to index.html (no server needed: the stick copies it)
   *   2. config.feed.url, fetched with the device token as a bearer header when private is true
   * Schema: docs/FEED.md. Tiles ask for a section by name and get null when it's missing. */
  function Feed(board) {
    this.board = board;
    this.data = null;
    this.updated = null;
    this.error = null;
    this.waiting = [];
    this.loading = false;
    this.fetchedAt = 0;
  }

  Feed.prototype.get = function (cb) {
    var self = this, cfg = this.board.config.feed || {};
    var maxAge = (cfg.refreshMinutes || 10) * 60000;
    if (this.data && this.board.now() - this.fetchedAt < maxAge) return cb(null, this.data);
    if (root.RETRO_FEED && !cfg.url) { this.accept(root.RETRO_FEED); return cb(null, this.data); }
    if (!cfg.url) return cb(new Error('No feed: add feed.js or config.feed.url'));
    this.waiting.push(cb);
    if (this.loading) return;
    this.loading = true;
    var headers = {};
    if (cfg['private'] && this.board.device.token) headers.Authorization = 'Bearer ' + this.board.device.token;
    getJSON(cfg.url, headers, function (err, d) {
      self.loading = false;
      if (err) {
        self.error = err;
        self.fetchedAt = self.board.now() - maxAge + 60000; // retry in a minute
      } else self.accept(d);
      var w = self.waiting; self.waiting = [];
      for (var i = 0; i < w.length; i++) w[i](self.data ? null : err, self.data, err);
    });
  };

  Feed.prototype.accept = function (d) {
    this.data = d || {};
    this.error = null;
    this.fetchedAt = this.board.now();
    var t = parseISO(this.data.updated);
    this.updated = isNaN(t) ? this.fetchedAt : t;
  };

  /* ---------- tile context ---------- */
  function makeCtx(board, el, item, spec) {
    var ctx = {
      el: el,
      body: el.querySelector('.mt-body'),
      type: item.type,
      title: item.title || spec.title || item.type,
      opts: extend({}, spec.defaults, item.options),
      config: board.config,
      device: board.device,
      size: { w: item.w, h: item.h },
      wide: item.w >= 4,
      tall: item.h >= 4,
      small: item.w === 1 && item.h === 1,
      updated: null,
      error: null,
      state: {},
      esc: esc,
      ago: ago,
      daysSince: function (iso) { return daysSince(iso, board.now()); },
      parseISO: parseISO,
      now: function () { return board.now(); },
      getJSON: function (url, cb, headers) { getJSON(url, headers || {}, cb); },
      // Sends the device token (if any) as a bearer header, for your own private endpoints.
      getPrivateJSON: function (url, cb) {
        var h = {};
        if (board.device.token) h.Authorization = 'Bearer ' + board.device.token;
        getJSON(url, h, cb);
      },
      // Calls cb(section) with feed[name], or shows a friendly empty state when the feed has none.
      section: function (name, cb) {
        board.feed.get(function (err, data, softErr) {
          if (err) { ctx.fail(err); return; }
          if (softErr) ctx.error = softErr; else ctx.error = null;
          ctx.updated = board.feed.updated;
          board.paintFreshness(ctx);
          var s = data[name];
          if (s == null || (s.length === 0)) { ctx.show(empty(ctx, spec.empty)); return; }
          try { cb(s, data); } catch (e) { ctx.fail(e); }
        });
      },
      show: function (html) { setFaces(board, ctx, [html]); },
      faces: function (list) { setFaces(board, ctx, list && list.length ? list : [empty(ctx, spec.empty)]); },
      fresh: function (when) { ctx.updated = when || board.now(); ctx.error = null; board.paintFreshness(ctx); },
      fail: function (err) {
        ctx.error = err;
        if (ctx.faceList == null) ctx.show('<div class="mt-name">' + esc(ctx.title) + '</div><p class="mt-err">' + esc(err && err.message || err) + '</p>');
        board.paintFreshness(ctx);
      }
    };
    return ctx;
  }

  function empty(ctx, text) {
    return '<div class="mt-name">' + esc(ctx.title) + '</div><p class="mt-quiet">' + esc(text || 'Nothing here yet') + '</p>';
  }

  // Faces are stacked in a .mt-reel; the reel slides up one face at a time (a CSS transform transition, which
  // IE 11 supports; no 3D, since IE 11 has no preserve-3d).
  function setFaces(board, ctx, list) {
    var same = ctx.faceList && ctx.faceList.join('\u0001') === list.join('\u0001');
    if (same) return;
    ctx.faceList = list;
    if (ctx.face == null || ctx.face >= list.length) ctx.face = 0;
    var html = '<div class="mt-reel">';
    var hgt = (100 / list.length).toFixed(4) + '%';
    for (var i = 0; i < list.length; i++) html += '<div class="mt-face" style="height:' + hgt + '">' + list[i] + '</div>';
    ctx.body.innerHTML = html + '</div>';
    ctx.reel = ctx.body.firstChild;
    placeReel(ctx, false);
    var dots = ctx.el.querySelector('.mt-pips');
    if (dots) dots.innerHTML = list.length > 1 ? repeat('<b></b>', list.length) : '';
    paintPips(ctx);
  }

  function placeReel(ctx, animate) {
    if (!ctx.reel) return;
    var y = -100 * ctx.face / ctx.faceList.length;
    var s = ctx.reel.style;
    s.height = (100 * ctx.faceList.length) + '%';
    if (!animate) s.transition = s.webkitTransition = 'none';
    else s.transition = s.webkitTransition = '';
    s.transform = s.msTransform = s.webkitTransform = 'translateY(' + y + '%)';
  }

  function paintPips(ctx) {
    var pips = ctx.el.querySelectorAll('.mt-pips b');
    for (var i = 0; i < pips.length; i++) pips[i].className = i === ctx.face ? 'on' : '';
  }

  /* ---------- the board ---------- */
  function Board(config, doc, now) {
    this.config = extend({ cols: 8, rows: 4, layout: [], night: [22, 6], plugins: [], flipSeconds: 6, panSeconds: 45, title: 'start' }, config);
    this.doc = doc;
    this.now = now || function () { return new Date().getTime(); };
    var params = hashParams(doc.location ? doc.location.hash : '');
    this.device = { token: params.device || '', guest: params.guest === '1' || this.config.guest === true };
    this.ctxs = [];
    this.flipIndex = 0;
    this.feed = new Feed(this);
  }

  // Panorama: when the layout holds more than one screen of tiles, the overflow becomes page 2, 3... and the
  // board pans between them (config.panSeconds), the way a Windows Phone hub swipes sideways.
  Board.prototype.mount = function (host) {
    var cfg = this.config, doc = this.doc;
    var layout = [];
    for (var j = 0; j < cfg.layout.length; j++) {
      var li = cfg.layout[j];
      if (li.off) continue;
      if (this.device.guest && li.personal) continue;
      layout.push(li);
    }
    host.className = 'mt-pano';
    this.pages = [];
    var remaining = layout, pageNo = 0, n = 0;
    while (remaining.length && pageNo < (cfg.maxPages || 4)) {
      var spots = pack(remaining, cfg.cols, cfg.rows);
      if (!spots.length) break;
      var grid = doc.createElement('div');
      grid.className = 'mt-grid';
      grid.style.left = (pageNo * 100) + '%';
      grid.style.msGridColumns = repeat('1fr ', cfg.cols);
      grid.style.msGridRows = repeat('1fr ', cfg.rows);
      grid.style.gridTemplateColumns = 'repeat(' + cfg.cols + ', 1fr)';
      grid.style.gridTemplateRows = 'repeat(' + cfg.rows + ', 1fr)';
      host.appendChild(grid);
      this.pages.push(grid);
      for (var i = 0; i < spots.length; i++) this.place(grid, extend({}, remaining[spots[i].index], spots[i]), pageNo, n++);
      var next = [];
      for (var k = 0; k < spots.skipped.length; k++) next.push(remaining[spots.skipped[k]]);
      remaining = next;
      pageNo++;
    }
    if (remaining.length && root.console) root.console.warn('Retro: ' + remaining.length + ' tiles did not fit on ' + pageNo + ' pages');
    this.page = 0;
    return this;
  };

  Board.prototype.place = function (grid, item, pageNo, n) {
    var spec = types[item.type];
    var el = this.doc.createElement('section');
    el.className = 'mt-tile mt-' + item.type + ' mt-w' + item.w + ' mt-h' + item.h + ' mt-c-' + (item.color || (spec && spec.color) || 'cobalt');
    el.style.msGridColumn = item.col; el.style.msGridColumnSpan = item.w;
    el.style.msGridRow = item.row; el.style.msGridRowSpan = item.h;
    el.style.gridColumn = item.col + ' / span ' + item.w;
    el.style.gridRow = item.row + ' / span ' + item.h;
    el.style.animationDelay = (n * 70) + 'ms'; // tiles turn in one after another, like the Start screen
    el.innerHTML = '<div class="mt-body"></div><div class="mt-pips"></div><div class="mt-age"></div>';
    grid.appendChild(el);
    if (!spec) { el.querySelector('.mt-body').innerHTML = '<p class="mt-err">Unknown tile: ' + esc(item.type) + '</p>'; return; }
    var ctx = makeCtx(this, el, item, spec);
    ctx.page = pageNo;
    ctx.freshMs = (item.freshMinutes || spec.freshMinutes || 120) * 60000;
    this.ctxs.push({ ctx: ctx, spec: spec });
    this.run(ctx, spec);
  };

  Board.prototype.pan = function (to) {
    if (!this.pages || this.pages.length < 2) return;
    this.page = to == null ? (this.page + 1) % this.pages.length : to;
    var host = this.pages[0].parentNode, s = host.style, x = 'translateX(' + (-100 * this.page) + '%)';
    s.transform = s.msTransform = s.webkitTransform = x;
  };

  Board.prototype.run = function (ctx, spec) {
    function tick() { try { spec.render(ctx); } catch (e) { ctx.fail(e); } }
    tick();
    root.setInterval(tick, (ctx.opts.every || spec.every || 300) * 1000);
    this.paintFreshness(ctx);
  };

  // One live tile turns at a time, round-robin. Calm beats busy on a wall.
  Board.prototype.flipNext = function () {
    var n = this.ctxs.length;
    for (var k = 0; k < n; k++) {
      var c = this.ctxs[this.flipIndex % n].ctx;
      this.flipIndex++;
      if (c.faceList && c.faceList.length > 1 && (c.page || 0) === (this.page || 0)) {
        c.face = (c.face + 1) % c.faceList.length;
        placeReel(c, true);
        paintPips(c);
        return c;
      }
    }
    return null;
  };

  Board.prototype.paintFreshness = function (ctx) {
    var el = ctx.el;
    var level = ctx.updated == null ? (ctx.error ? 'stale' : 'unknown') : freshness(this.now() - ctx.updated, ctx.freshMs);
    el.className = el.className.replace(/ mt-(fresh|aging|stale|unknown)/g, '') + ' mt-' + level;
    var age = el.querySelector('.mt-age');
    if (!age) return;
    if (ctx.error) age.innerHTML = esc(ctx.updated ? 'offline \u00b7 ' + ago(this.now() - ctx.updated) : 'offline');
    else age.innerHTML = level === 'aging' || level === 'stale' ? esc(ago(this.now() - ctx.updated)) : '';
  };

  Board.prototype.repaintAll = function () {
    for (var i = 0; i < this.ctxs.length; i++) this.paintFreshness(this.ctxs[i].ctx);
  };

  // Reload only when the page's own address answers. A reload while Wi-Fi is down leaves IE on an error page that
  // never retries, so offline we keep the old page (it still shows cached data) and try again in 5 minutes.
  function reloadWhenReachable(root) {
    var loc = root.location;
    if (loc.protocol === 'file:') { loc.reload(); return; }
    var again = function () { root.setTimeout(function () { reloadWhenReachable(root); }, 300000); };
    var x = new root.XMLHttpRequest();
    x.open('GET', loc.pathname + '?alive=' + new Date().getTime(), true);
    x.timeout = 15000;
    x.onload = function () { if (x.status >= 200 && x.status < 400) loc.reload(); else again(); };
    x.onerror = again;
    x.ontimeout = again;
    x.send();
  }

  function isNight(hour, night) {
    if (!night) return false;
    var start = night[0], end = night[1];
    return start > end ? (hour >= start || hour < end) : (hour >= start && hour < end);
  }

  function repeat(s, n) { var a = ''; for (var i = 0; i < n; i++) a += s; return a; }

  function loadScripts(doc, list, done) {
    var i = 0;
    (function next() {
      if (i >= list.length) return done();
      var s = doc.createElement('script');
      s.src = list[i++];
      s.onload = next;
      s.onerror = function () { if (root.console) root.console.error('Retro: could not load ' + s.src); next(); };
      doc.body.appendChild(s);
    })();
  }

  // Settings from the URL fragment, so one public copy of the page can serve any device:
  //   #device=TOKEN   pairs the device with your private feed (sent only as a bearer header)
  //   &relay=1        feed from /feed (private) and weather from /weather on the same host (relay/worker.js)
  //   &guest=1        hide personal tiles
  //   &title=..&city=..&lat=..&lon=..&units=..&theme=..   display settings (the stick writes these)
  function applyHash(config, params) {
    var c = extend({}, config);
    if (params.relay === '1') {
      c.feed = extend({}, c.feed, { url: '/feed', 'private': true });
      c.weatherUrl = '/weather';
    }
    if (params.feed) c.feed = extend({}, c.feed, { url: params.feed, 'private': !!params.device });
    // Display settings from the stick (same names as settings.txt, lowercase).
    return applySettings(c, { title: params.title, city: params.city, lat: params.lat, lon: params.lon,
      units: params.units, theme: params.theme });
  }

  // settings.js is written by the USB stick from settings.txt (title, city, units, theme, feed URL), so people
  // never have to edit JavaScript to get their own board.
  function applySettings(config, st) {
    if (!st) return config;
    var c = extend({}, config);
    if (st.title) c.title = st.title;
    if (st.theme) c.theme = st.theme;
    if (st.units) c.units = st.units;
    if (st.lat && st.lon) c.location = { lat: +st.lat, lon: +st.lon, name: st.city || '' };
    if (st.night) c.night = st.night;
    if (st.feedUrl) c.feed = extend({}, c.feed, { url: st.feedUrl, 'private': true });
    if (st.weatherUrl) c.weatherUrl = st.weatherUrl;
    return c;
  }

  // The feed may carry a "board" section (title, location, layout, theme...) that overrides config. That lets
  // your look and your tiles travel with your private feed instead of living in a public file.
  function mergeFeedBoard(config, feed) {
    if (feed && feed.board) {
      var b = extend({}, feed.board);
      delete b.feed; // the feed can't redirect itself
      return extend({}, config, b);
    }
    return config;
  }

  function start(config) {
    var doc = root.document;
    var params = hashParams(doc.location ? doc.location.hash : '');
    var cfg = applySettings(config || root.RETRO_CONFIG || {}, root.RETRO_SETTINGS);
    cfg = applyHash(cfg, params);
    if (!(cfg.feed && cfg.feed.url)) cfg = mergeFeedBoard(cfg, root.RETRO_FEED);
    var board = new Board(cfg, doc);
    function go() {
      loadScripts(doc, board.config.plugins, function () {
        var head = doc.getElementById('title');
        if (head) head.innerHTML = esc(board.config.title);
        board.mount(doc.getElementById('board'));
        doc.title = board.config.title;
        function mood() {
          var night = isNight(new Date().getHours(), board.config.night);
          doc.documentElement.className = (night ? 'mt-night' : 'mt-day') + (board.device.guest ? ' mt-guest' : '') +
            (board.config.theme ? ' mt-theme-' + board.config.theme : '');
          board.repaintAll();
        }
        mood();
        root.setInterval(mood, 60000);
        root.setInterval(function () { board.flipNext(); }, board.config.flipSeconds * 1000);
        root.setInterval(function () { board.pan(); }, (board.config.panSeconds || 45) * 1000);
        // Long-running kiosks leak memory. Reload every few hours; the device's nightly restart covers the rest.
        root.setTimeout(function () { reloadWhenReachable(root); }, (board.config.reloadHours || 6) * 3600000);
      });
    }
    // With a remote feed, read it first so its board section can shape the layout.
    if (cfg.feed && cfg.feed.url) {
      board.feed.get(function (err, data) {
        if (!err && data && data.board) {
          var keep = board.feed;
          board = new Board(mergeFeedBoard(cfg, data), doc);
          board.feed = keep; keep.board = board;
        }
        go();
      });
    } else go();
    return board;
  }

  root.Retro = {
    tile: tile,
    start: start,
    types: types,
    _: { pack: pack, freshness: freshness, ago: ago, hashParams: hashParams, isNight: isNight, esc: esc, reloadWhenReachable: reloadWhenReachable,
      parseISO: parseISO, daysSince: daysSince, Board: Board, sizes: SIZES, applyHash: applyHash, mergeFeedBoard: mergeFeedBoard, applySettings: applySettings }
  };
})(this);
