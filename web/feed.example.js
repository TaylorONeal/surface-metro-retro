/* Sample feed so the board looks alive before you connect your own. Everyone in it is invented.
 * Your agent writes your real feed (same shape) as feed.js next to index.html, or serves it from a private URL
 * set in config.feed.url. The full schema, field by field: docs/FEED.md.
 *
 * The dates here are computed relative to "now" so the demo never goes stale. A real feed uses plain ISO
 * strings, e.g. "2026-03-02T09:30:00-08:00". */
(function () {
  var now = new Date().getTime();
  function at(hours) { return new Date(now + hours * 3600000).toISOString(); }
  function daysAgo(d) { return new Date(now - d * 86400000).toISOString(); }

  window.RETRO_FEED = {
    updated: at(0),
    focus: {
      title: 'Send the tool library pitch to the neighborhood board',
      why: 'The board meets Thursday. If it is not in their inbox by tonight it waits a month, and the spring launch slips with it.',
      next: 'Open the draft, cut the budget section to one table, hit send',
      story: 'Neighborhood tool library'
    },
    next: [
      { when: at(1.5), title: 'Call with Priya about the shed lease', prep: 'Bring the two quotes and the insurance question', why: 'Lease decides whether the library has a home by April' },
      { when: at(5), title: 'Dentist', prep: 'Leave by 3:40, parking is slow on Tuesdays' },
      { when: at(26), title: 'Sailboat survey', prep: 'Charge the moisture meter, print the hull checklist', why: 'Survey result decides restore or sell' }
    ],
    surfacing: [
      { kind: 'follow-up', title: 'Thank Marco for the drill donation', detail: 'He dropped off six tools last week and has not heard back.', because: 'donations with no thank-you within 7 days usually stop' },
      { kind: 'pattern', title: 'Third late night this week', detail: 'Mornings after late nights have had no deep-work block. Tomorrow has the board pitch follow-ups.', because: 'the pattern showed up 3 times in 6 days' },
      { kind: 'opening', title: 'Library grant reopens Monday', detail: 'Same program that funded the next town over. The pitch draft covers most of the form.', because: 'it matches an active story and a draft already exists' },
      { kind: 'heads-up', title: 'Rain Thursday afternoon', detail: 'The boat cover is still off from Saturday.', because: 'forecast plus an open item tagged outdoor' }
    ],
    blockers: [
      { title: 'Shed lease terms', since: daysAgo(9), unblock: 'One decision: accept the 2-year term or walk', waiting_on: 'you' },
      { title: 'Insurance quote for lending tools', since: daysAgo(3), unblock: 'Nudge the broker with the inventory list', waiting_on: 'the broker' }
    ],
    narratives: [
      { title: 'Neighborhood tool library', chapter: 'chapter 3: finding a home', momentum: 'rising', last: 'Pitch drafted, 40 tools pledged', next: 'Board approval Thursday' },
      { title: 'Restoring the sailboat', chapter: 'chapter 2: honest assessment', momentum: 'stalled', last: 'Stripped the deck hardware two weeks ago', next: 'Survey decides restore or sell' },
      { title: 'Getting better at hard feedback', chapter: 'chapter 1: noticing', momentum: 'steady', last: 'Gave direct notes on the flyer instead of rewriting it', next: 'One direct note a day this week' }
    ],
    patterns: [
      { name: 'asleep before midnight', days: [1, 1, 0, 1, 1, 1, 0, 1, 1, 0, 1, 0, 0, 1], note: 'Slipping this week. The two misses in a row lined up with the evenings you worked on the pitch.' },
      { name: 'deep-work block', days: [1, 0, 1, 1, 1, 0, 0, 1, 1, 1, 0, 1, 0, 0], note: 'Strong on weekdays when it is booked before 10. The unbooked days are the misses.' },
      { name: 'outside for 20 min', days: [1, 1, 1, 0, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1] }
    ],
    growth: {
      edge: 'Saying the hard thing early and kindly',
      practice: 'One direct note a day, said in the first two minutes',
      evidence: ['Told the printer the flyer proof was wrong on the spot', 'Asked Priya for the real lease number instead of guessing', 'Still softened the budget concern into a maybe'],
      question: 'What are you not saying because it would be easier to fix it yourself?'
    },
    missions: [
      { name: 'Tool library launch', status: 'go', last: 'Pitch drafted', next: 'Board vote' },
      { name: 'Sailboat', status: 'hold', last: 'Hardware off', next: 'Survey' },
      { name: 'Taxes', status: 'risk', last: 'Nothing since January', next: 'Find the 1099s' },
      { name: 'Garden beds', status: 'go', last: 'Soil ordered', next: 'Build frames' }
    ],
    people: [
      { name: 'Ana', days_since: 41, cadence_days: 14, context: 'Asked about her new job last time' },
      { name: 'Dad', days_since: 9, cadence_days: 7, context: 'His knee appointment was last week' },
      { name: 'Jules', days_since: 20, cadence_days: 30 }
    ],
    signature: {
      era: 'Builder era: tools, repair, local things',
      shift: 'from reading about projects to running one',
      voice: 'Shorter messages, more questions, fewer apologies than last spring.',
      note: 'You start more conversations than you used to with the neighborhood group, and fewer with old friends.'
    }
  };
})();
