/* surfacing: proactive surfacing, on a Surface. The thing you didn't ask for but should see now: a follow-up
 * that's due, a pattern your agent noticed, an opening, a nudge. Every card says why it surfaced, so you can
 * trust it or argue with it. Feed section "surfacing": [{ kind, title, detail, because }].
 * kind is one of: follow-up, pattern, opening, nudge, heads-up (free text works too). */
(function () {
var GLYPH = { 'follow-up': '\u21aa', pattern: '\u223f', opening: '\u2197', nudge: '\u2022', 'heads-up': '!' };
Retro.tile('surfacing', {
  title: 'surfacing',
  color: 'teal',
  every: 120,
  empty: 'Nothing surfacing. That\u2019s allowed.',
  render: function (ctx) {
    ctx.section('surfacing', function (list) {
      var esc = ctx.esc, faces = [];
      for (var i = 0; i < list.length; i++) {
        var s = list[i], kind = s.kind || 'nudge';
        faces.push('<div class="mt-name"><span class="mt-glyph">' + esc(GLYPH[kind] || '\u2022') + '</span> ' + esc(kind) + '</div>' +
          '<div class="mt-title">' + esc(s.title) + '</div>' +
          (s.detail ? '<div class="mt-detail">' + esc(s.detail) + '</div>' : '') +
          (s.because ? '<div class="mt-meta">surfaced because ' + esc(s.because) + '</div>' : ''));
      }
      ctx.faces(faces);
    });
  }
});
})();
