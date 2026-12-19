/* focus: today's one thing. Not a to-do list: the single move that pushes your main story forward, why it
 * matters, and the very next physical step. Feed section "focus": { title, why, next, story }. */
(function () {
Retro.tile('focus', {
  title: 'today\u2019s one thing',
  color: 'orange',
  every: 120,
  empty: 'Ask your agent to pick one move for today',
  render: function (ctx) {
    ctx.section('focus', function (f) {
      var esc = ctx.esc;
      var faces = ['<div class="mt-name">' + esc(ctx.title) + '</div><div class="mt-title">' + esc(f.title) + '</div>' +
        (f.next ? '<div class="mt-detail">next step: ' + esc(f.next) + '</div>' : '')];
      if (f.why) faces.push('<div class="mt-name">why it matters</div><div class="mt-detail mt-lead">' + esc(f.why) + '</div>' +
        (f.story ? '<div class="mt-meta">part of: ' + esc(f.story) + '</div>' : ''));
      ctx.faces(faces);
    });
  }
});
})();
