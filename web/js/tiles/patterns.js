/* patterns: strips of the last 14 days for the few things worth watching (sleep before midnight, a walk, a
 * deep-work block, no doomscroll). A strip is evidence, not a grade: the note says what the agent read in it.
 * Feed section "patterns": [{ name, days: [1,0,1,...], note }] with the oldest day first. */
(function () {
Retro.tile('patterns', {
  title: 'patterns',
  color: 'emerald',
  every: 600,
  empty: 'Pick two or three things worth watching',
  render: function (ctx) {
    ctx.section('patterns', function (list) {
      var esc = ctx.esc, rows = '', notes = [], max = ctx.size.h >= 4 ? 6 : 3;
      for (var i = 0; i < list.length && i < max; i++) {
        var p = list[i], days = (p.days || []).slice(-14), dots = '', hit = 0;
        for (var j = 0; j < days.length; j++) { dots += '<b class="' + (days[j] ? 'on' : '') + '"></b>'; if (days[j]) hit++; }
        rows += '<div class="mt-strip"><span>' + esc(p.name) + '</span><em>' + hit + '/' + days.length + '</em><div>' + dots + '</div></div>';
        if (p.note) notes.push('<div class="mt-name">' + esc(p.name) + '</div><div class="mt-detail mt-lead">' + esc(p.note) + '</div>');
      }
      ctx.faces(['<div class="mt-name">' + esc(ctx.title) + '</div>' + rows].concat(notes));
    });
  }
});
})();
