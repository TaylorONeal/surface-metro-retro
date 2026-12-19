/* missions: mission control for your projects. Face 1 is the board: every mission with a go / hold / risk
 * square. The next faces walk the ones that need you, with the last move and the next. Feed section
 * "missions": [{ name, status: "go"|"hold"|"risk", last, next }]. */
(function () {
Retro.tile('missions', {
  title: 'mission control',
  color: 'steel',
  every: 300,
  empty: 'No missions listed',
  render: function (ctx) {
    ctx.section('missions', function (list) {
      var esc = ctx.esc, rows = '', faces = [], max = ctx.size.h >= 4 ? 9 : 4;
      for (var i = 0; i < list.length; i++) {
        var m = list[i], st = m.status || 'go';
        if (i < max) rows += '<div class="mt-row"><b class="mt-st mt-st-' + esc(st) + '"></b>' + esc(m.name) + '</div>';
        if (st !== 'go') faces.push('<div class="mt-name"><b class="mt-st mt-st-' + esc(st) + '"></b> ' + esc(st) + '</div>' +
          '<div class="mt-title">' + esc(m.name) + '</div>' +
          (m.last ? '<div class="mt-detail">last: ' + esc(m.last) + '</div>' : '') +
          (m.next ? '<div class="mt-detail">next: ' + esc(m.next) + '</div>' : ''));
      }
      ctx.faces(['<div class="mt-name">' + esc(ctx.title) + '</div>' + rows].concat(faces));
    });
  }
});
})();
