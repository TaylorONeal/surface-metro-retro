/* framework (optional): a thinking framework of the day, from the public Mirror Palace library
 * (https://github.com/TaylorONeal/mirror-palace, MIT). data/frameworks.js holds the 42-day rotation as generic
 * questions, nothing personal. Rebuild it with: node scripts/mirror-palace.mjs <path to a mirror-palace clone> */
(function () {
Retro.tile('framework', {
  title: 'framework of the day',
  color: 'indigo',
  every: 1800,
  freshMinutes: 0,
  render: function (ctx) {
    var data = window.RETRO_FRAMEWORKS, esc = ctx.esc;
    if (!data || !data.days || !data.days.length) return ctx.show('<div class="mt-name">' + esc(ctx.title) + '</div><p class="mt-quiet">Add data/frameworks.js</p>');
    var start = ctx.parseISO(data.start), d = new Date(ctx.now());
    var today = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
    var n = Math.floor((today - start) / 86400000), len = data.days.length;
    var f = data.days[((n % len) + len) % len];
    ctx.faces(['<div class="mt-name">' + esc(ctx.title) + '</div><div class="mt-title">' + esc(f.name) + '</div>' +
        (f.theme ? '<div class="mt-meta">' + esc(f.theme) + '</div>' : ''),
      '<div class="mt-name">ask yourself</div><div class="mt-title mt-light">' + esc(f.question) + '</div>']);
  }
});
})();
