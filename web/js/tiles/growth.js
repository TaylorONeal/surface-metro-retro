/* growth: the edge you're practicing on, not a goal you're grading. What you're working on, how you're
 * practicing it, this week's evidence, and one question to sit with. Feed section "growth":
 * { edge, practice, evidence: [..], question }. */
(function () {
Retro.tile('growth', {
  title: 'growth edge',
  color: 'lime',
  every: 600,
  empty: 'Name one thing you\u2019re learning to do better',
  render: function (ctx) {
    ctx.section('growth', function (g) {
      var esc = ctx.esc, faces = [];
      faces.push('<div class="mt-name">' + esc(ctx.title) + '</div><div class="mt-title">' + esc(g.edge) + '</div>' +
        (g.practice ? '<div class="mt-detail">practice: ' + esc(g.practice) + '</div>' : ''));
      if (g.evidence && g.evidence.length) {
        var li = '';
        for (var i = 0; i < g.evidence.length && i < 4; i++) li += '<li>' + esc(g.evidence[i]) + '</li>';
        faces.push('<div class="mt-name">evidence this week</div><ul class="mt-list">' + li + '</ul>');
      }
      if (g.question) faces.push('<div class="mt-name">sit with this</div><div class="mt-title mt-light">' + esc(g.question) + '</div>');
      ctx.faces(faces);
    });
  }
});
})();
