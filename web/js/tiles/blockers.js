/* blockers: what's stuck, for how long, and the one thing that would unstick it. A blocker that has sat for a
 * week turns the tile red, because the age of a blocker is the signal. Feed section "blockers":
 * [{ title, since, unblock, waiting_on }]. */
(function () {
Retro.tile('blockers', {
  title: 'blockers',
  color: 'crimson',
  every: 300,
  empty: 'Nothing blocked. Rare. Enjoy it.',
  render: function (ctx) {
    ctx.section('blockers', function (list) {
      var esc = ctx.esc, faces = [], worst = 0;
      for (var i = 0; i < list.length; i++) {
        var b = list[i], d = ctx.daysSince(b.since);
        if (d > worst) worst = d;
        faces.push('<div class="mt-name">stuck' + (d != null ? ' ' + (d === 0 ? 'since today' : d + (d === 1 ? ' day' : ' days')) : '') + '</div>' +
          '<div class="mt-title">' + esc(b.title) + '</div>' +
          (b.unblock ? '<div class="mt-detail">unblock: ' + esc(b.unblock) + '</div>' : '') +
          (b.waiting_on ? '<div class="mt-meta">waiting on ' + esc(b.waiting_on) + '</div>' : ''));
      }
      ctx.el.className = ctx.el.className.replace(/ mt-hot/g, '') + (worst >= 7 ? ' mt-hot' : '');
      ctx.faces(faces);
    });
  }
});
})();
