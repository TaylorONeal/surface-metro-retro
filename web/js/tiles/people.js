/* people: who you'd want to hear from you. Sorted by drift: days since you last talked divided by how often you
 * want to. Marked personal in the example config, so guest mode (#guest=1) hides it.
 * Feed section "people": [{ name, days_since, cadence_days, context }]. Use first names or initials. */
(function () {
Retro.tile('people', {
  title: 'reach out',
  color: 'violet',
  every: 600,
  empty: 'Everyone\u2019s heard from you lately',
  render: function (ctx) {
    ctx.section('people', function (list) {
      var esc = ctx.esc, sorted = list.slice(0), faces = [];
      sorted.sort(function (a, b) { return drift(b) - drift(a); });
      for (var i = 0; i < sorted.length && i < 5; i++) {
        var p = sorted[i];
        if (drift(p) < 1) break;
        faces.push('<div class="mt-name">' + esc(String(days(p))) + ' days</div><div class="mt-title">' + esc(p.name) + '</div>' +
          (p.context ? '<div class="mt-detail">' + esc(p.context) + '</div>' : ''));
      }
      ctx.faces(faces);
    });
  }
});
// Feed values are coerced to whole numbers before any math or markup: a string in days_since never reaches the page.
function num(v) { var n = Number(v); return isFinite(n) ? n : 0; }
function days(p) { return Math.max(0, Math.round(num(p.days_since))); }
function drift(p) { return days(p) / Math.max(1, num(p.cadence_days) || 30); }
})();
