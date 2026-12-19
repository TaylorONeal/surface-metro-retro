/* next-up: deeper than a calendar. Each event comes with what to bring, what to decide, and why it matters,
 * so the wall preps you instead of just reminding you. Feed section "next": [{ when, title, prep, why, where }].
 * Past events drop off 15 minutes after they start. */
(function () {
Retro.tile('next-up', {
  title: 'next up',
  color: 'magenta',
  every: 60,
  empty: 'Clear runway. Nothing on the books.',
  defaults: { max: 4 },
  render: function (ctx) {
    ctx.section('next', function (list) {
      var esc = ctx.esc, now = ctx.now(), faces = [];
      for (var i = 0; i < list.length && faces.length < ctx.opts.max; i++) {
        var e = list[i], t = ctx.parseISO(e.when);
        if (!isNaN(t) && t < now - 15 * 60000) continue;
        faces.push('<div class="mt-name">' + esc(isNaN(t) ? (e.when || ctx.title) : until(t - now)) + '</div>' +
          '<div class="mt-title">' + esc(e.title) + '</div>' +
          (e.prep ? '<div class="mt-detail">prep: ' + esc(e.prep) + '</div>' : '') +
          (e.why && ctx.size.h > 1 ? '<div class="mt-meta">' + esc(e.why) + '</div>' : ''));
      }
      ctx.faces(faces);
    });
  }
});

function until(ms) {
  var m = Math.round(ms / 60000);
  if (m <= 0) return 'now';
  if (m < 60) return 'in ' + m + ' min';
  var h = Math.round(m / 60);
  if (h < 24) return 'in ' + h + ' h';
  var d = Math.round(h / 24);
  return d === 1 ? 'tomorrow' : 'in ' + d + ' days';
}
})();
