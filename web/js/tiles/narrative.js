/* narrative: your work and life as stories, not tickets. Each arc has a chapter (where it is), momentum
 * (rising, steady, stalled), the last real move and the next one. Feed section "narratives":
 * [{ title, chapter, momentum, last, next }]. */
(function () {
var ARROW = { rising: '\u2197', steady: '\u2192', stalled: '\u2198' };
Retro.tile('narrative', {
  title: 'the story so far',
  color: 'mauve',
  every: 300,
  empty: 'No arcs yet. Your agent can draft them from your notes.',
  render: function (ctx) {
    ctx.section('narratives', function (list) {
      var esc = ctx.esc, faces = [];
      for (var i = 0; i < list.length; i++) {
        var n = list[i], mo = n.momentum || 'steady';
        faces.push('<div class="mt-name">' + esc(n.chapter || ctx.title) + '</div>' +
          '<div class="mt-title">' + esc(n.title) + ' <span class="mt-mo mt-mo-' + esc(mo) + '">' + (ARROW[mo] || '') + '</span></div>' +
          (n.last ? '<div class="mt-detail">last: ' + esc(n.last) + '</div>' : '') +
          (n.next ? '<div class="mt-detail">next: ' + esc(n.next) + '</div>' : ''));
      }
      ctx.faces(faces);
    });
  }
});
})();
