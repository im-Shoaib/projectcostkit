#!/usr/bin/env node
// Interior painting cost pages for the same 20 states as the exterior series.
// Reuses the verified wage, metro and licensing data in states.js.
// Usage: node admin/scripts/states-interior.js
const fs = require('fs');
const path = require('path');
const { STATES, SRC, LOCAL, RRP_OWN, ONET, US, factor, money, cents, pct } = require('./states.js');

const SITE = path.resolve(__dirname, '..', '..');
const LO = 2, HI = 6, WALLS = 2.75; // Angi 2026, per sq ft of floor area
const ROOMS = [['Bedroom', 300, 750], ['Bathroom', 200, 500], ['Kitchen', 570, 1210], ['Living room', 900, 2000]];
const ANGI_INT = '[Angi: 2026 interior and exterior painting costs](https://www.angi.com/articles/cost-paint-interior-and-exterior.htm)';
const HOMEGUIDE = '[HomeGuide: How much does it cost to paint a room?](http://homeguide.com/costs/cost-to-paint-a-room)';
// Biggest states first, two pages a day from Dec 24, after the national guide (Dec 23).
const ORDER = ['California', 'Texas', 'Florida', 'New York', 'Pennsylvania', 'Illinois', 'Ohio', 'Georgia', 'North Carolina', 'Michigan',
  'New Jersey', 'Virginia', 'Arizona', 'Tennessee', 'Massachusetts', 'Indiana', 'Maryland', 'Missouri', 'Colorado', 'Wisconsin'];
const START = new Date(Date.UTC(2026, 11, 24));
const dateFor = (name) => { const d = new Date(START); d.setUTCDate(d.getUTCDate() + Math.floor(ORDER.indexOf(name) / 2)); return d.toISOString().slice(0, 10); };
const slugOf = (s) => 'cost-to-paint-house-interior-' + s.name.toLowerCase().replace(/ /g, '-');
const round10 = (x) => Math.round(x / 10) * 10;

const nat = JSON.parse(fs.readFileSync(SITE + '/content/posts/cost-to-paint-house-interior.json', 'utf8'));

const posts = STATES.map((s) => {
  const f = factor(s.wage), lo = +(LO * f).toFixed(2), hi = +(HI * f).toFixed(2), walls = +(WALLS * f).toFixed(2);
  const r2 = [2000 * lo, 2000 * hi];
  const mSorted = s.metros.map((m) => ({ name: m[0], w: m[1], f: factor(m[1]) })).sort((a, b) => b.w - a.w);
  const top = mSorted[0], low = mSorted[mSorted.length - 1];
  const others = STATES.filter((x) => x !== s).sort((a, b) => a.name.localeCompare(b.name)).map((x) => `[${x.name}](/blog/${slugOf(x)}/)`);
  const lic = s.license.replace(/\{STATE\}/g, s.name);
  const ext = 'cost-to-paint-house-exterior-' + s.name.toLowerCase().replace(/ /g, '-');
  const lead = RRP_OWN[s.abbr]
    ? `If your home was built before 1978, the old paint on walls, doors and trim may contain lead. ${s.name} runs its own Renovation, Repair and Painting program under EPA authorization, so painters who sand or scrape that paint are certified through the state. Ask to see the certification before work starts.`
    : `If your home was built before 1978, the old paint on walls, doors and trim may contain lead. Under EPA's Renovation, Repair and Painting rule, contractors who sand or scrape that paint must be certified lead-safe and seal off the work area. Ask to see the firm's certification before work starts, and expect it to add some cost.`;
  const sizes = [1000, 1500, 2000, 2500, 3000].map((a) => `| ${a.toLocaleString('en-US')} sq ft | About ${money(a * walls)} | ${money(a * lo)} to ${money(a * hi)} |`).join('\n');
  const rooms = ROOMS.map((r) => `| ${r[0]} | ${money(round10(r[1] * f))} to ${money(round10(r[2] * f))} |`).join('\n');
  const metroRows = s.metros.map((m) => { const mf = factor(m[1]); return `| ${m[0]} | ${cents(m[1])} | ${money(2000 * LO * mf)} to ${money(2000 * HI * mf)} |`; }).join('\n');

  const body = `In ${s.name}, painting the inside of a typical 2,000 sq ft home costs about **${money(r2[0])} to ${money(r2[1])}** in 2026, or ${cents(lo)} to ${cents(hi)} per square foot of floor area. That is our estimate, built from national prices and what painters in ${s.name} earn: a median of ${cents(s.wage)} an hour, ${pct(s.wage)} the national median of $23.75.

Use the estimator above with your own home size, or paste in a quote to see where it falls.

## ${s.name} vs national interior painting prices

| | ${s.name} | National |
| --- | --- | --- |
| Per sq ft of floor area | ${cents(lo)} to ${cents(hi)} | $2.00 to $6.00 |
| Walls only, typical rate | About ${cents(walls)} | About $2.75 |
| 2,000 sq ft home | ${money(r2[0])} to ${money(r2[1])} | $4,000 to $12,000 |
| Painter median wage | ${cents(s.wage)} an hour | $23.75 an hour |

The national figures come from Angi's 2026 cost data. To adjust them for ${s.name}, we treat about 80% of a paint job as labor and scale that share by the ratio of ${s.name} painter wages to the national median. Paint and supplies cost about the same everywhere, so they stay as they are.

## Interior painting cost in ${s.name} by home size

| Home size (floor area) | Walls only, typical | Walls, ceilings and trim |
| --- | --- | --- |
${sizes}

Walls alone land near the low end of the range. Add ceilings, trim, doors and repairs and you move toward the top. Always ask whether a painter's rate is per square foot of floor or of painted surface: they are different measures, and a per-surface rate can look cheaper than it is.

## Cost per room in ${s.name}

Many people paint one or two rooms at a time. These are Angi's national room prices, adjusted the same way for ${s.name} labor:

| Room | Typical price in ${s.name} |
| --- | --- |
${rooms}

Small rooms cost more per square foot than big ones, because moving furniture, masking and cleanup take about the same time in any room. Grouping several rooms into one job usually lowers the price per room.

## Prices by metro area

Painter wages vary inside ${s.name}, and so do prices. Here is the estimate for a 2,000 sq ft home in the state's larger metro areas:

| Metro area | Painter median wage | 2,000 sq ft interior |
| --- | --- | --- |
${metroRows}

${top.name} has the highest painter wages of these metros at ${cents(top.w)} an hour, and ${low.name} the lowest at ${cents(low.w)}. On a 2,000 sq ft home, that gap works out to roughly ${money(2000 * LO * (top.f - low.f))} to ${money(2000 * HI * (top.f - low.f))}.

## What moves the price

- **Scope.** Walls only is the cheapest job. Ceilings, trim, doors and cabinets each add labor.
- **Wall condition.** Patching cracks, nail holes and water stains takes time before any paint goes on.
- **Color changes.** Going from dark to light, or the reverse, often needs a primer coat and an extra finish coat. See [how many coats of paint you need](/blog/how-many-coats-of-paint/).
- **Ceiling height.** Rooms over about 10 feet need taller ladders or scaffolding and take longer.
- **Furniture and occupancy.** An empty home is faster to paint than one that is lived in.

## Lead paint in older homes

${lead}

## Hiring a painter in ${s.name}

${lic}

Get at least three written quotes for the same scope, and make sure each one lists which rooms, which surfaces, how many coats and which paint line. If one quote is far below the others, ask what it leaves out.

## DIY vs hiring a pro

Doing it yourself cuts the bill to paint and supplies, often $500 to $1,500 for a whole home, but it takes many evenings and weekends. Work out how much paint you need with our [paint calculator](/blog/paint-calculator/), and see the full national breakdown in our guide to the [cost to paint a house interior](/blog/cost-to-paint-house-interior/).

## Frequently asked questions

### How much does it cost to paint a 2,000 sq ft house interior in ${s.name}?

About ${money(r2[0])} to ${money(r2[1])} in 2026. Walls alone run about ${money(2000 * walls)}, and adding ceilings and trim pushes you toward the top of the range.

### How much does it cost to paint one room in ${s.name}?

A bedroom typically costs about ${money(round10(300 * f))} to ${money(round10(750 * f))}, and a living room about ${money(round10(900 * f))} to ${money(round10(2000 * f))}, depending on size, ceilings and how much prep the walls need.

### Where in ${s.name} is interior painting most expensive?

Of the metro areas above, ${top.name} has the highest painter wages, and ${low.name} the lowest. Prices follow wages because labor is most of the bill.

### Do I need a licensed painter in ${s.name}?

${s.licSrc.length ? lic.split('. ').slice(0, 2).join('. ') + '.' : 'It depends on your city or county, so ask your local building department. Either way, ask for proof of liability insurance.'}

## Next step

Planning the outside too? See the [cost to paint a house exterior in ${s.name}](/blog/${ext}/). Interior prices in other states: ${others.join(', ')}.

*Estimates for 2026, based on national averages adjusted for ${s.name} labor costs. Real quotes vary by home, painter and scope.*

## Sources

- [O*NET OnLine: Painters, Construction and Maintenance wages in ${s.name} (BLS 2025 wage data)](${ONET(s.abbr)})
- ${ANGI_INT}
- ${HOMEGUIDE}
${s.licSrc.map((x) => '- ' + x).join('\n')}${s.licSrc.length ? '\n' : ''}- ${RRP_OWN[s.abbr] ? SRC.rrpStates : SRC.rrp}
`;
  const desc = `Painting a house interior in ${s.name} costs about ${money(r2[0])} to ${money(r2[1])} for 2,000 sq ft in 2026. See room prices and costs by metro area.`;
  return {
    title: `Cost to Paint a House Interior in ${s.name} (2026)`,
    slug: slugOf(s), description: desc, category: 'painting', date: dateFor(s.name), status: 'published', series: 'interior-paint-state',
    seoTitle: `Cost to Paint a House Interior in ${s.name} (2026)`,
    cover: Object.assign({}, nat.cover), ogImage: nat.ogImage,
    tool: { id: 'interior-cost', name: 'Interior painting cost', short: 'Price range by home size, or check a quote', icon: 'room', defaults: { lo, hi }, note: `Default rates are ${cents(lo)} to ${cents(hi)} per square foot of floor area: the national $2 to $6 range from Angi, adjusted for ${s.name} painter wages (BLS 2025).` },
    keywords: [`cost to paint house interior ${s.name}`, `interior painting cost ${s.name}`, `cost to paint a room ${s.name}`, `painters ${s.name} prices`],
    related: ['cost-to-paint-house-interior', 'cost-to-paint-a-room', 'paint-calculator'],
    takeaways: [
      `A 2,000 sq ft home costs about ${money(r2[0])} to ${money(r2[1])} to paint inside in ${s.name}, or ${cents(lo)} to ${cents(hi)} per square foot of floor.`,
      `Single rooms run about ${money(round10(300 * f))} to ${money(round10(750 * f))} for a bedroom and ${money(round10(900 * f))} to ${money(round10(2000 * f))} for a living room.`,
      `${s.name} painters earn a median ${cents(s.wage)} an hour, ${pct(s.wage)} the national $23.75, and labor is most of the bill.`
    ],
    body
  };
});

for (const p of posts) {
  if (p.description.length < 110 || p.description.length > 160) console.log('DESC LEN', p.slug, p.description.length);
  fs.writeFileSync(`${SITE}/content/posts/${p.slug}.json`, JSON.stringify(p, null, 2) + '\n');
}
console.log('wrote', posts.length, 'interior state pages,', posts[0].date, 'to', posts.map((p) => p.date).sort().pop());
