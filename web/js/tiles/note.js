/* note: a fixed message. The Wi-Fi password for guests, a house rule, a quote. No feed needed. */
(function () {
Retro.tile('note', {
  title: 'note',
  color: 'amber',
  every: 3600,
  defaults: { label: 'note', text: '' },
  render: function (ctx) {
    ctx.show('<div class="mt-name">' + ctx.esc(ctx.opts.label) + '</div><div class="mt-title">' + ctx.esc(ctx.opts.text) + '</div>');
    ctx.fresh();
  }
});
})();
