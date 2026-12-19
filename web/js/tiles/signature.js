/* signature (optional): a mirror from Personal Signature (https://github.com/TaylorONeal/personal-signature, MIT),
 * which builds a private, local portrait from your own exports. Your agent copies a few lines of its output into
 * the feed. Feed section "signature": { era, shift, voice, note }. Marked personal in the example config. */
(function () {
Retro.tile('signature', {
  title: 'signature',
  color: 'sienna',
  every: 1800,
  empty: 'Optional: connect Personal Signature',
  render: function (ctx) {
    ctx.section('signature', function (s) {
      var esc = ctx.esc, faces = [];
      if (s.era) faces.push('<div class="mt-name">this era</div><div class="mt-title">' + esc(s.era) + '</div>' + (s.shift ? '<div class="mt-detail">shifting: ' + esc(s.shift) + '</div>' : ''));
      if (s.voice) faces.push('<div class="mt-name">your voice lately</div><div class="mt-detail mt-lead">' + esc(s.voice) + '</div>');
      if (s.note) faces.push('<div class="mt-name">worth noticing</div><div class="mt-detail mt-lead">' + esc(s.note) + '</div>');
      ctx.faces(faces);
    });
  }
});
})();
