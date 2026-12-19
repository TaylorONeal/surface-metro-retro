/* weather: Open-Meteo (free, no key). Face 1: now, condition, high and low. Face 2: the next 12 hours as bars
 * (height is temperature, brighter is more chance of rain). Plain divs, so it draws in IE 11.
 * config.weatherUrl lets a relay stand in for api.open-meteo.com if the device's old TLS can't reach it. */
(function () {
Retro.tile('weather', {
  title: 'weather',
  color: 'cyan',
  every: 900,
  freshMinutes: 60,
  defaults: {},
  render: function (ctx) {
    var units = ctx.opts.units || ctx.config.units || 'fahrenheit';
    var loc = ctx.opts.location || ctx.config.location, esc = ctx.esc;
    if (!loc) return ctx.show('<div class="mt-name">weather</div><p class="mt-quiet">Set location in config or settings.txt</p>');
    var base = ctx.config.weatherUrl || 'https://api.open-meteo.com/v1/forecast';
    var url = base + '?latitude=' + loc.lat + '&longitude=' + loc.lon +
      '&current=temperature_2m,weather_code&hourly=temperature_2m,precipitation_probability' +
      '&daily=temperature_2m_max,temperature_2m_min,weather_code&forecast_days=2&timezone=auto' +
      '&temperature_unit=' + (units === 'celsius' ? 'celsius' : 'fahrenheit');
    ctx.getJSON(url, function (err, d) {
      if (err) return ctx.fail(err);
      var nowKey = String(d.current.time).slice(0, 13), start = 0, i;
      for (i = 0; i < d.hourly.time.length; i++) if (String(d.hourly.time[i]).slice(0, 13) === nowKey) { start = i; break; }
      var temps = d.hourly.temperature_2m.slice(start, start + 12);
      var rain = d.hourly.precipitation_probability.slice(start, start + 12);
      var lo = Math.min.apply(null, temps), hi = Math.max.apply(null, temps), span = Math.max(1, hi - lo), bars = '';
      for (i = 0; i < temps.length; i++) {
        bars += '<i style="height:' + (20 + 80 * (temps[i] - lo) / span).toFixed(0) + '%;opacity:' +
          (0.4 + 0.6 * (rain[i] || 0) / 100).toFixed(2) + '"></i>';
      }
      var wet = Math.max.apply(null, rain.concat([0]));
      var now = '<div class="mt-name">' + esc(loc.name || 'weather') + '</div>' +
        '<div class="mt-big">' + Math.round(d.current.temperature_2m) + '&deg;</div>' +
        '<div class="mt-sub">' + esc(describe(d.current.weather_code)) + '</div>' +
        '<div class="mt-meta">' + Math.round(d.daily.temperature_2m_max[0]) + '&deg; / ' + Math.round(d.daily.temperature_2m_min[0]) + '&deg;</div>';
      if (ctx.small) { ctx.show('<div class="mt-big">' + Math.round(d.current.temperature_2m) + '&deg;</div>'); return ctx.fresh(); }
      ctx.faces([now,
        '<div class="mt-name">next 12 hours</div><div class="mt-sub">' + (wet >= 40 ? 'rain likely, up to ' + wet + '%' : 'dry, rain under ' + Math.max(wet, 0) + '%') +
          '</div><div class="mt-ribbon">' + bars + '</div>',
        '<div class="mt-name">tomorrow</div><div class="mt-big">' + Math.round(d.daily.temperature_2m_max[1]) + '&deg;</div>' +
          '<div class="mt-sub">' + esc(describe(d.daily.weather_code[1])) + ', low ' + Math.round(d.daily.temperature_2m_min[1]) + '&deg;</div>']);
      ctx.fresh();
    });
  }
});

function describe(code) {
  if (code === 0) return 'clear';
  if (code <= 2) return 'partly cloudy';
  if (code === 3) return 'cloudy';
  if (code <= 48) return 'fog';
  if (code <= 57) return 'drizzle';
  if (code <= 67) return 'rain';
  if (code <= 77) return 'snow';
  if (code <= 82) return 'showers';
  if (code <= 86) return 'snow showers';
  return 'storms';
}
})();
