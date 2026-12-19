/* clock: the time, big and thin, Metro style. Wide and large tiles add the date and a day bar; a second face
 * shows how much of the day and the week is gone. */
(function () {
var DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
var MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];

Retro.tile('clock', {
  title: 'clock',
  color: 'cobalt',
  every: 15,
  freshMinutes: 0,
  defaults: { hour12: true },
  render: function (ctx) {
    var d = new Date(), h = d.getHours(), m = d.getMinutes();
    var ampm = '';
    if (ctx.opts.hour12) { ampm = h < 12 ? 'am' : 'pm'; h = h % 12 || 12; }
    var time = h + '<span class="mt-colon">:</span>' + (m < 10 ? '0' : '') + m;
    var date = DAYS[d.getDay()] + ', ' + MONTHS[d.getMonth()] + ' ' + d.getDate();
    var dayPct = Math.round(100 * (d.getHours() * 60 + m) / 1440);
    var weekPct = Math.round(100 * (((d.getDay() + 6) % 7) * 1440 + d.getHours() * 60 + m) / 10080);
    var first = '<div class="mt-huge">' + time + (ampm ? '<span class="mt-ampm">' + ampm + '</span>' : '') + '</div>' +
      (ctx.small ? '' : '<div class="mt-sub">' + date + '</div>') +
      (ctx.small ? '' : '<div class="mt-bar"><i style="width:' + dayPct + '%"></i></div>');
    if (!ctx.wide) return ctx.show(first);
    ctx.faces([first,
      '<div class="mt-name">today</div><div class="mt-big">' + dayPct + '%</div><div class="mt-sub">of the day is behind you</div>' +
      '<div class="mt-bar"><i style="width:' + weekPct + '%"></i></div><div class="mt-meta">' + weekPct + '% of the week</div>']);
  }
});
})();
