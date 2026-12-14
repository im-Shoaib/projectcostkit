// Builds "Cost to Paint a House Exterior in <State> (2026)" pages from sourced state data.
const fs = require('fs');
const SITE = require('path').resolve(__dirname, '..', '..');
const US = 23.75, LO = 1.5, HI = 4, LABOR = 0.8;
const ONET = abbr => `https://www.onetonline.org/link/localwages/47-2141.00?st=${abbr}`;
const SRC = {
  nerd: '[NerdWallet: Cost to paint a house in 2026 (Angi data)](https://www.nerdwallet.com/home-ownership/home-improvement/learn/save-on-cost-to-paint-a-house)',
  angi: '[Angi: How much do painters charge?](https://www.angi.com/articles/how-much-do-painters-charge.htm)',
  sw: '[Sherwin-Williams painting FAQ: temperature and drying](https://www.sherwin-williams.com/en-us/project-center/faqs/paint-faq)',
  rrp: '[EPA: Renovation, Repair and Painting program for consumers](https://www.epa.gov/lead/renovation-repair-and-painting-rrp-program-consumers)',
  rrpStates: '[EPA: RRP firm certification and states that run their own programs](https://www.epa.gov/lead/renovation-repair-and-painting-program-firm-certification)',
  nahb25: '[NAHB: Exterior wall materials on homes started in 2025](https://www.nahb.org/blog/2026/07/2025-exterior-materials)',
  eoh23: '[NAHB Eye on Housing: Stucco remains most used exterior wall material (2023 data)](https://eyeonhousing.org/2024/07/stucco-remains-most-used-principal-exterior-wall-material/)'
};
const SIDING = {
  pacific: { text: 'Stucco is the main wall finish on most new California homes. In the Pacific region, which includes California, 62% of new single-family homes started in 2023 had stucco walls, based on Census construction data analyzed by NAHB. Stucco is rough and porous, so it takes more paint per square foot than smooth siding and is usually sprayed and back-rolled. On a stucco house, expect a quote toward the upper half of the range.', src: 'eoh23' },
  wsc: { text: 'Brick is the most common wall material on new Texas-area homes. In the West South Central region, which includes Texas, 54% of new single-family homes started in 2025 had brick or brick veneer walls, according to NAHB. Brick is usually left unpainted, so on many Texas houses the paint job is mostly trim, soffits, fascia, doors and any wood or fiber cement siding. That can put a full-brick house well under the per-square-foot range, so ask for a quote based on what will actually be painted.', src: 'nahb25' },
  satl: { text: 'Stucco leads on new homes in the South Atlantic region, which includes {STATE}: it was the most common wall material on new single-family homes started in 2023, at 39.4%, based on Census data analyzed by NAHB. Stucco takes more paint per square foot than smooth siding and is usually sprayed and back-rolled, so stucco houses tend to land in the upper half of the range. Wood and fiber cement siding fall in the middle.', src: 'eoh23' },
  midatl: { text: 'Vinyl siding dominates new homes in this part of the country. In the Mid-Atlantic region, which includes {STATE}, 73% of new single-family homes started in 2025 had vinyl as the main wall material, according to NAHB. Vinyl is often left unpainted, so on a newer vinyl-sided house the job may be mostly trim, doors, porches and railings. Older homes with wood clapboard are a different job: scraping, priming and caulking can take as long as the painting.', src: 'nahb25' },
  mtn: { text: 'Stucco leads on new homes in the Mountain region, which includes {STATE}: it was the most common wall material on new single-family homes started in 2023, at 52.7%, based on Census data analyzed by NAHB. Stucco is rough and porous, so it takes more paint per square foot than smooth siding and is usually sprayed and back-rolled. On a stucco house, expect a quote toward the upper half of the range.', src: 'eoh23' },
  ne: { text: 'Vinyl siding dominates new homes in New England. In the New England region, which includes {STATE}, 72% of new single-family homes started in 2025 had vinyl as the main wall material, according to NAHB. Vinyl is often left unpainted, so on a newer vinyl-sided house the job may be mostly trim, doors and porches. Much of the older housing has wood clapboard or shingles, and there scraping, priming and caulking can take as long as the painting.', src: 'nahb25' },
  wnc: { text: 'Vinyl siding is the most common wall material on new homes in the West North Central region, which includes {STATE}: it was used on 47% of new single-family homes started in 2025, according to NAHB. Vinyl is often left unpainted, so on a newer vinyl-sided house the paint job may be mostly trim, doors and porches. Older wood-sided houses need scraping, priming and caulking first, which is where the hours go.', src: 'nahb25' },
  esc: { text: 'Two materials lead on new homes in the East South Central region, which includes {STATE}. Brick or brick veneer was the most common wall material on new single-family homes started in 2023, at 44.6%, and vinyl siding led in 2025, at 39%, based on Census data analyzed by NAHB. Brick is usually left unpainted and vinyl often is too, so on many newer houses the job is mostly trim, soffits, doors and any wood or fiber cement siding. Ask for a quote based on what will actually be painted.', src: ['eoh23', 'nahb25'] },
  enc: { text: 'Vinyl siding dominates new homes in the Great Lakes states. In the East North Central region, which includes {STATE}, 71% of new single-family homes started in 2025 had vinyl as the main wall material, according to NAHB. Vinyl is often left unpainted, so on a newer vinyl-sided house the paint job may be mostly trim, doors and porches. Older wood-sided houses need scraping, priming and caulking first, which is where the hours go.', src: 'nahb25' }
};
const SEASON = {
  north: 'Winters here are too cold for exterior paint. Sherwin-Williams says the air, the surface and the paint all need to be at or above 35°F, and the first 48 hours after painting are the critical drying window. In practice that leaves late spring to early fall, which is also when painters are busiest. Booking in late winter for a spring start often gets you a better date, and sometimes a better price.',
  south: 'Cold is rarely the problem here; rain and humidity are. Sherwin-Williams says the first 48 hours after painting are the critical drying window, and paint needs dry weather to cure, so a good painter watches the forecast and works around storms. Spring and fall are the easiest seasons. In midsummer, crews often start early and avoid walls in full afternoon sun.',
  mid: 'Winter days here often fall below the 35°F that Sherwin-Williams gives as the minimum for the air, the surface and the paint, and the first 48 hours after painting are the critical drying window. Spring and fall are the best seasons. Summer works too, as long as the crew watches for storms and avoids walls in full afternoon sun.',
  az: 'In most of Arizona the problem is heat, not cold. In summer, crews start at first light and follow the shade around the house, because paint on a hot wall in direct sun dries too fast to level and bond well. The mild months from fall to spring are the easiest time to paint in the low deserts. Higher up, around Flagstaff and Prescott, winter cold rules out painting for part of the year: Sherwin-Williams says the air, the surface and the paint all need to be at or above 35°F, and the first 48 hours after painting are the critical drying window.',
  ca: 'Most of California can be painted most of the year. The limits are rain in winter and heat. Sherwin-Williams says the first 48 hours after painting are the critical drying window, so painters avoid days with rain in the forecast. Inland, crews start early and follow the shade around the house in summer.'
};
const LOCAL = 'Licensing for painting-only work is mostly a local matter in {STATE}, so ask your city or county building department what applies where you live. Whatever the rules, ask every painter for a certificate of liability insurance, and check that it is current.';
const STATES = [
  { name: 'California', abbr: 'CA', wage: 28.38, region: 'pacific', season: 'ca',
    metros: [['Los Angeles-Long Beach-Anaheim', 28.41], ['San Francisco-Oakland-Fremont', 30.58], ['San Diego-Chula Vista-Carlsbad', 26.91], ['Sacramento-Roseville-Folsom', 28.61], ['Riverside-San Bernardino-Ontario', 23.51]],
    license: 'California is strict. Any job where labor and materials total $1,000 or more needs a licensed contractor, and so does any job that needs a building permit or where the person hires workers. The limit was raised from $500 on January 1, 2025. Painters normally hold the C-33 Painting and Decorating license. Look up the license number on the Contractors State License Board site before you sign, and ask for proof of liability insurance.',
    licSrc: ['[CSLB: Handyperson exemption rises to $1,000 in 2025](https://www.cslb.ca.gov/Resources/PressReleases/2024/AB2622.FINAL.pdf)'] },
  { name: 'Texas', abbr: 'TX', wage: 21.86, region: 'wsc', season: 'south',
    metros: [['Houston-Pasadena-The Woodlands', 22.18], ['Dallas-Fort Worth-Arlington', 21.90], ['Austin-Round Rock-San Marcos', 22.38], ['San Antonio-New Braunfels', 20.88]],
    license: LOCAL, licSrc: [] },
  { name: 'Florida', abbr: 'FL', wage: 22.85, region: 'satl', season: 'south',
    metros: [['Miami-Fort Lauderdale-West Palm Beach', 23.31], ['Tampa-St. Petersburg-Clearwater', 22.87], ['Jacksonville', 23.09], ['Orlando-Kissimmee-Sanford', 21.73]],
    license: 'Florida does not require a state contractor license for painting. It is on the list of work that needs no state license from the Department of Business and Professional Regulation, as summarized by Columbia County. Counties and cities can still require a local business tax receipt or certificate of competency, so check with your county building department. Ask every painter for a certificate of liability insurance.',
    licSrc: ['[Columbia County, FL: DBPR license requirements and exemptions](https://www.columbiacountyfla.com/Downloads/Building%20&%20Zoning/Contractor%20License%20Registration%20Information/3_DBPR%20License%20Requirements%20and%20Exemptions.pdf)'] },
  { name: 'New York', abbr: 'NY', wage: 28.64, region: 'midatl', season: 'north',
    metros: [['New York-Newark-Jersey City', 29.53], ['Buffalo-Cheektowaga', 25.64], ['Albany-Schenectady-Troy', 24.83], ['Rochester', 22.71]],
    license: 'In New York City, painting on its own is on the Department of Consumer and Worker Protection list of work that does not need a Home Improvement Contractor license. Repairs over $200 and remodeling do need one, so a job that mixes painting with carpentry may be different. Outside the city, some counties license home improvement contractors, so check with your county consumer affairs office. Everywhere, ask for a certificate of liability insurance.',
    licSrc: ['[NYC311: Home Improvement Contractor license](https://portal.311.nyc.gov/article/?kanumber=KA-01808)'] },
  { name: 'Pennsylvania', abbr: 'PA', wage: 25.06, region: 'midatl', season: 'north',
    metros: [['Philadelphia-Camden-Wilmington', 27.60], ['Harrisburg-Carlisle', 25.87], ['Allentown-Bethlehem-Easton', 24.46], ['Pittsburgh', 23.79]],
    license: 'Pennsylvania requires contractors who do at least $5,000 of home improvement work a year to register with the Attorney General under the Home Improvement Consumer Protection Act. Registered contractors get a PA number, which you can verify on the Attorney General website. Ask for it, along with a certificate of liability insurance.',
    licSrc: ['[Pennsylvania Attorney General: Home improvement contractor registration](https://www.attorneygeneral.gov/resources/home-improvement-contractor-registration/)'] },
  { name: 'Illinois', abbr: 'IL', wage: 29.45, region: 'enc', season: 'north',
    metros: [['Chicago-Naperville-Elgin', 29.68], ['Rockford', 34.95], ['Peoria', 30.98], ['Springfield', 30.74]],
    license: LOCAL, licSrc: [] },
  { name: 'Ohio', abbr: 'OH', wage: 23.77, region: 'enc', season: 'north',
    metros: [['Columbus', 24.91], ['Cincinnati', 24.12], ['Cleveland', 23.84], ['Dayton-Kettering-Beavercreek', 22.75]],
    license: LOCAL, licSrc: [] },
  { name: 'Georgia', abbr: 'GA', wage: 23.24, region: 'satl', season: 'south',
    metros: [['Atlanta-Sandy Springs-Roswell', 23.83], ['Savannah', 22.14], ['Augusta-Richmond County', 19.75], ['Athens-Clarke County', 19.74]],
    license: LOCAL, licSrc: [] },
  { name: 'North Carolina', abbr: 'NC', wage: 21.21, region: 'satl', season: 'south',
    metros: [['Durham-Chapel Hill', 22.37], ['Raleigh-Cary', 21.81], ['Charlotte-Concord-Gastonia', 21.59], ['Greensboro-High Point', 20.13]],
    license: 'North Carolina licenses general contractors for larger projects through the NC Licensing Board for General Contractors, which you can search by name, license number or county. A typical exterior paint job costs far less than the board threshold, so for painting-only work, focus on insurance, references and a written scope. Ask every painter for a certificate of liability insurance.',
    licSrc: ['[NC Licensing Board for General Contractors: FAQ for consumers](https://nclbgc.org/faq-consumers/)'] },
  { name: 'Michigan', abbr: 'MI', wage: 24.35, region: 'enc', season: 'north',
    metros: [['Detroit-Warren-Dearborn', 27.08], ['Ann Arbor', 28.47], ['Lansing-East Lansing', 25.68], ['Grand Rapids-Wyoming-Kentwood', 23.50]],
    license: 'Michigan requires contractors offering residential building or maintenance and alteration work of $600 or more in labor and materials to be licensed by the Department of Licensing and Regulatory Affairs (LARA). LARA does not list painting among its alteration trades on its homeowner page, so if you are unsure whether your job is covered, search the LARA license database or call its Residential Builders section. Either way, ask for a certificate of liability insurance.',
    licSrc: ['[Michigan LARA: Helpful information for homeowners](https://www.michigan.gov/lara/bureau-list/bcc/Sections/Licensing-Section/residential-builders/lic-info/helpful-information-for-homeowners)'] },
  { name: 'New Jersey', abbr: 'NJ', wage: 28.49, region: 'midatl', season: 'north', date: '2026-12-05',
    metros: [['New York-Newark-Jersey City', 29.53], ['Trenton-Princeton', 28.66], ['Philadelphia-Camden-Wilmington', 27.60], ['Atlantic City-Hammonton', 25.45], ['Vineland', 23.28]],
    license: 'New Jersey requires home improvement contractors to register with the Division of Consumer Affairs, and the state counts painting as home improvement. A registered contractor has an NJHIC number that has to appear in its ads, and towns will not issue construction permits to unregistered contractors who need to register. Check the number with the Division of Consumer Affairs before you sign, and ask for a certificate of liability insurance.',
    licSrc: ['[NJ Division of Consumer Affairs: Hiring home improvement contractors](https://www.njconsumeraffairs.gov/News/Consumer%20Briefs/hiring-home-improvement-contractors.pdf)', '[Ocean County, NJ: Home improvement contractors](https://co.ocean.nj.us/OC/ConsumerAffairs/frmHomeContractors.aspx)'] },
  { name: 'Virginia', abbr: 'VA', wage: 22.82, region: 'satl', season: 'mid', date: '2026-12-05',
    metros: [['Washington-Arlington-Alexandria', 24.31], ['Richmond', 22.92], ['Virginia Beach-Chesapeake-Norfolk', 22.65], ['Charlottesville', 22.02], ['Roanoke', 21.65]],
    license: 'Virginia requires a contractor license from the Department of Professional and Occupational Regulation (DPOR) for any job valued at $1,000 or more, labor and materials together, which covers almost any exterior repaint. Ask for the license number and check it, along with any past discipline, in DPOR\'s License Lookup before you sign. Ask for a certificate of liability insurance too.',
    licSrc: ['[Virginia DPOR: Improve your spring improvements](https://www.dpor.virginia.gov/news/NewsReleases_ImproveYourSpringImprovements)'] },
  { name: 'Arizona', abbr: 'AZ', wage: 23.20, region: 'mtn', season: 'az', date: '2026-12-05',
    metros: [['Phoenix-Mesa-Chandler', 23.49], ['Flagstaff', 22.56], ['Tucson', 21.63], ['Prescott Valley-Prescott', 21.21], ['Yuma', 19.03]],
    license: 'Arizona licenses contractors through the Registrar of Contractors (ROC). A license is generally required when labor and materials total $1,000 or more, or when the work needs a building permit, so most exterior repaints call for a licensed painter. Anyone working under the small-job exemption has to say "not a licensed contractor" in their ads. Look up the ROC license number before you sign, and ask for a certificate of liability insurance.',
    licSrc: ['[Arizona Registrar of Contractors: License classifications and the handyman exemption](https://roc.az.gov/license-classifications-page)', '[Arizona Commerce Authority: Handyman licensing](https://www.azcommerce.com/small-business/checklist-items/additional-business-occupations-and-activities/handyman/)'] },
  { name: 'Tennessee', abbr: 'TN', wage: 20.78, region: 'esc', season: 'mid', date: '2026-12-05',
    metros: [['Chattanooga', 22.82], ['Memphis', 21.45], ['Nashville-Davidson-Murfreesboro-Franklin', 21.31], ['Clarksville', 20.42], ['Knoxville', 19.44]],
    license: 'In Tennessee, any job of $25,000 or more needs a contractor license from the Board for Licensing Contractors. In nine counties (Bradley, Davidson, Hamilton, Haywood, Knox, Marion, Robertson, Rutherford and Shelby), remodeling jobs from $3,000 to $24,999, painting included, also need a state Home Improvement license. Outside those counties, smaller jobs fall under local rules. Either way, ask for a certificate of liability insurance.',
    licSrc: ['[Tennessee Board for Licensing Contractors: Home Improvement license](https://www.tn.gov/commerce/regboards/contractors/license/get/home-improvement.html)'] },
  { name: 'Massachusetts', abbr: 'MA', wage: 27.65, region: 'ne', season: 'north', date: '2026-12-05',
    metros: [['Boston-Cambridge-Newton', 27.80], ['Amherst Town-Northampton', 26.46], ['Worcester', 26.08], ['Springfield', 23.86], ['Pittsfield', 24.21]],
    license: 'Massachusetts requires contractors who work on existing owner-occupied homes with one to four units to register as Home Improvement Contractors (HIC), and the state lists exterior painting as work that needs that registration. Check the registration number with the state\'s online search before you sign. Hiring a registered contractor also makes you eligible for the state\'s Residential Contractors\' Guaranty Fund if a job goes wrong. Ask for a certificate of liability insurance too.',
    licSrc: ['[Mass.gov: Do I need to register as a Home Improvement Contractor?](https://www.mass.gov/info-details/hic-contractor-resources)', '[Mass.gov: HIC homeowner resources](https://www.mass.gov/info-details/hic-homeowner-resources)'] },
  { name: 'Indiana', abbr: 'IN', wage: 24.16, region: 'enc', season: 'north', date: '2026-12-05',
    metros: [['Indianapolis-Carmel-Greenwood', 24.47], ['Evansville', 26.16], ['Fort Wayne', 23.62], ['South Bend-Mishawaka', 23.47], ['Lafayette-West Lafayette', 22.11]],
    license: LOCAL, licSrc: [] },
  { name: 'Maryland', abbr: 'MD', wage: 23.62, region: 'satl', season: 'mid', date: '2026-12-05',
    metros: [['Washington-Arlington-Alexandria', 24.31], ['Lexington Park', 24.40], ['Baltimore-Columbia-Towson', 23.36], ['Salisbury', 21.13], ['Hagerstown-Martinsburg', 20.71]],
    license: 'Maryland counts house painting, inside and out, as home improvement, so a painter who contracts with you needs a license from the Maryland Home Improvement Commission (MHIC). Licensed contractors have to show the license number on their contracts, trucks and ads, and you can check it with the Maryland Department of Labor. Hiring a licensed contractor also gives you access to the state\'s Guaranty Fund for losses the Commission or a court finds the contractor caused. Ask for a certificate of liability insurance too.',
    licSrc: ['[Maryland Home Improvement Commission: Do you need a license to do that?](https://labor.maryland.gov/license/mhic/mhicfaq.shtml)', '[Calvert County, MD: Hiring a contractor](https://calvertcountymd.gov/514/Hiring-a-Contractor)'] },
  { name: 'Missouri', abbr: 'MO', wage: 27.65, region: 'wnc', season: 'mid', date: '2026-12-05',
    metros: [['St. Louis', 28.75], ['Jefferson City', 26.02], ['Kansas City', 24.07], ['Springfield', 22.53], ['Columbia', 22.24]],
    license: LOCAL, licSrc: [] },
  { name: 'Colorado', abbr: 'CO', wage: 25.47, region: 'mtn', season: 'north', date: '2026-12-05',
    metros: [['Denver-Aurora-Centennial', 27.92], ['Boulder', 25.37], ['Fort Collins-Loveland', 23.51], ['Colorado Springs', 23.31], ['Pueblo', 22.61]],
    license: LOCAL, licSrc: [] },
  { name: 'Wisconsin', abbr: 'WI', wage: 24.08, region: 'enc', season: 'north', date: '2026-12-05',
    metros: [['Madison', 27.16], ['Milwaukee-Waukesha', 24.34], ['Appleton', 24.34], ['Green Bay', 23.02], ['Eau Claire', 22.71]],
    license: LOCAL, licSrc: [] }
];
const RRP_OWN = { GA: true, NC: true, MA: true, WI: true };
const money = x => '$' + Math.round(x).toLocaleString('en-US');
const cents = x => '$' + x.toFixed(2);
const factor = w => (1 - LABOR) + LABOR * (w / US);
const slugOf = s => 'cost-to-paint-house-exterior-' + s.name.toLowerCase().replace(/ /g, '-');
const pct = w => { const d = Math.round((w / US - 1) * 100); return d === 0 ? 'about the same as' : Math.abs(d) + '% ' + (d > 0 ? 'above' : 'below'); };

const posts = STATES.map((s, idx) => {
  const f = factor(s.wage), lo = +(LO * f).toFixed(2), hi = +(HI * f).toFixed(2);
  const r2 = [2000 * lo, 2000 * hi];
  const mSorted = s.metros.map(m => ({ name: m[0], w: m[1], f: factor(m[1]) })).sort((a, b) => b.w - a.w);
  const top = mSorted[0], low = mSorted[mSorted.length - 1];
  const others = STATES.filter(x => x !== s).sort((a, b) => a.name.localeCompare(b.name)).map(x => `[${x.name}](/blog/${slugOf(x)}/)`);
  const sid = SIDING[s.region], siding = sid.text.replace(/\{STATE\}/g, s.name);
  const lic = s.license.replace(/\{STATE\}/g, s.name);
  const lead = RRP_OWN[s.abbr]
    ? `If your house was built before 1978, the old paint may contain lead. ${s.name} is one of the states EPA authorizes to run its own Renovation, Repair and Painting program, so painters who disturb old paint there are certified through the state program instead of EPA. Ask to see the certification before work starts.`
    : `If your house was built before 1978, the old paint may contain lead. Under EPA's Renovation, Repair and Painting rule, contractors who disturb that paint must be certified lead-safe and follow containment and cleanup steps. Ask to see the firm's certification before work starts, and expect it to add some cost.`;
  const sizes = [1500, 2000, 2500, 3000].map(a => `| ${a.toLocaleString('en-US')} sq ft | ${money(a * lo)} to ${money(a * hi)} |`).join('\n');
  const metroRows = s.metros.map(m => { const mf = factor(m[1]); return `| ${m[0]} | ${cents(m[1])} | ${money(2000 * LO * mf)} to ${money(2000 * HI * mf)} |`; }).join('\n');
  const seasonText = SEASON[s.season];
  const seasonFaq = s.season === 'az' ? 'In the low deserts, fall through spring, when you can paint in mild weather and avoid summer heat. Around Flagstaff and Prescott, late spring to early fall, when nights stay above freezing. Either way, you want about 48 hours of good weather after each coat.' : s.season === 'mid' ? 'Spring and fall are easiest. In winter, wait for a stretch of days when the air and walls stay at or above 35°F, and in summer avoid storms and walls in full afternoon sun. You want about 48 hours of dry weather after each coat.' : s.season === 'north' ? 'Late spring to early fall, when the air and walls stay at or above 35°F and you can count on two dry days in a row. Book early: painters fill their calendars by spring.' : s.season === 'ca' ? 'Most of the year works, but avoid the rainy winter weeks and the hottest inland days. You want about 48 hours of dry weather after each coat.' : 'Spring and fall are easiest. You need about 48 hours of dry weather after each coat, so a painter will schedule around rain and avoid walls in full summer sun.';
  const body = `In ${s.name}, painting the outside of a typical 2,000 sq ft home costs about **${money(r2[0])} to ${money(r2[1])}** in 2026, or ${cents(lo)} to ${cents(hi)} per square foot of living area. That is our estimate, built from national prices and what painters in ${s.name} actually earn: a median of ${cents(s.wage)} an hour, ${pct(s.wage)} the national median of $23.75.

| | ${s.name} | National |
| --- | --- | --- |
| Per sq ft of home | ${cents(lo)} to ${cents(hi)} | $1.50 to $4.00 |
| 2,000 sq ft home | ${money(r2[0])} to ${money(r2[1])} | $3,000 to $8,000 |
| Painter median wage | ${cents(s.wage)} an hour | $23.75 an hour |

## ${s.name} exterior painting cost by home size

| Home size (living area) | Typical cost in ${s.name} |
| --- | --- |
${sizes}

These are typical ranges for a full repaint with normal prep. A small, simple house with sound paint lands near the low end. Two stories, heavy scraping, wood repairs or premium paint push you toward the top. Enter your own home size and any quote you have in the calculator above.

## Prices in ${s.name}'s largest metro areas

Painter wages are not the same across the state, so neither are prices. Here is the same 2,000 sq ft house in ${s.name}'s major metro areas:

| Metro area | Painter median wage | 2,000 sq ft home |
| --- | --- | --- |
${metroRows}

The gap between ${top.name} and ${low.name} is ${cents(top.w - low.w)} an hour in wages, which works out to roughly ${money(2000 * LO * (top.f - low.f))} to ${money(2000 * HI * (top.f - low.f))} on this one job. Small towns and rural areas usually sit closer to the lower metro numbers.

## What affects the price in ${s.name}

**Siding.** ${siding}

**Weather and timing.** ${seasonText}

**Prep.** On older houses, scraping peeling paint, replacing soft boards, caulking and spot-priming can take longer than the painting itself. If two quotes are far apart, compare the prep each one includes before you compare the totals. Our [national guide to exterior painting costs](/blog/cost-to-paint-house-exterior/) covers the other price factors in detail.

## Hiring a painter in ${s.name}

${lic}

${lead}

Get at least two or three written quotes that list the same things: which surfaces, how many coats, which paint line, what prep and repairs, and who cleans up. A quote far below the range usually skips prep or uses fewer coats.

## How we worked out these prices

National data from Angi, reported by NerdWallet, puts exterior painting at $1.50 to $4 per square foot of living area. Angi says labor makes up 75% to 95% of a professional paint job. We took 80% as the labor share and adjusted that part by ${s.name}'s painter wage compared with the national median, using Bureau of Labor Statistics 2025 wage data:

**${s.name} rate = national rate × (0.2 + 0.8 × ${cents(s.wage)} ÷ $23.75) = national rate × ${f.toFixed(3)}**

Paint and supplies cost about the same everywhere, so only the labor part moves. Treat the results as a planning range, not a quote. Local demand, the season and each painter's overhead all shift real prices.

## Frequently asked questions

### How much does it cost to paint a 2,000 sq ft house in ${s.name}?

About ${money(r2[0])} to ${money(r2[1])} for the outside, with most jobs in the middle of that range. In ${top.name} expect more, about ${money(2000 * LO * top.f)} to ${money(2000 * HI * top.f)}.

### Where in ${s.name} is exterior painting most expensive?

Of the metro areas above, ${top.name} has the highest painter wages at ${cents(top.w)} an hour, and ${low.name} the lowest at ${cents(low.w)}. Prices follow wages because labor is most of the bill.

### When is the best time to paint a house in ${s.name}?

${seasonFaq}

### Do I need a licensed painter in ${s.name}?

${s.licSrc.length ? lic.split('. ').slice(0, 2).join('. ') + '.' : `It depends on your city or county, so ask your local building department. Either way, ask for proof of liability insurance.`}

## Next step

Work out how much paint the job needs with our [exterior paint calculator](/blog/exterior-paint-calculator/), then compare quotes against the range above. Prices in other states: ${others.join(', ')}.

*Estimates for 2026, based on national averages adjusted for ${s.name} labor costs. Real quotes vary by house, painter and season.*

## Sources

- [O*NET OnLine: Painters, Construction and Maintenance wages in ${s.name} (BLS 2025 wage data)](${ONET(s.abbr)})
- ${SRC.nerd}
- ${SRC.angi}
${[].concat(sid.src).map(k => '- ' + SRC[k]).join('\n')}
- ${SRC.sw}
${s.licSrc.map(x => '- ' + x).join('\n')}${s.licSrc.length ? '\n' : ''}- ${RRP_OWN[s.abbr] ? SRC.rrpStates : SRC.rrp}
`;
  const ext = JSON.parse(fs.readFileSync(SITE + '/content/posts/cost-to-paint-house-exterior.json', 'utf8'));
  const desc = `Painting a house exterior in ${s.name} costs about ${money(r2[0])} to ${money(r2[1])} for 2,000 sq ft in 2026. See prices by home size and metro area.`;
  return {
    title: `Cost to Paint a House Exterior in ${s.name} (2026)`,
    slug: slugOf(s), description: desc, category: 'painting', date: s.date || '2026-10-30', status: 'published', series: 'exterior-paint-state',
    seoTitle: `Cost to Paint a House Exterior in ${s.name} (2026)`,
    cover: Object.assign({}, ext.cover, { alt: ext.cover.alt }), ogImage: ext.ogImage,
    tool: { id: 'exterior-cost', name: 'Exterior painting cost', short: 'Price range by home size, or check a quote', icon: 'housecost', defaults: { lo, hi }, note: `Default rates are ${cents(lo)} to ${cents(hi)} per square foot of home: the national $1.50 to $4 range from Angi, adjusted for ${s.name} painter wages (BLS 2025).` },
    keywords: [`cost to paint a house exterior ${s.name}`, `exterior painting cost ${s.name}`, `house painters ${s.name} cost`, `how much to paint a house in ${s.name}`],
    related: ['cost-to-paint-house-exterior', 'exterior-paint-calculator', 'how-many-coats-of-paint'],
    takeaways: [
      `A 2,000 sq ft home costs about ${money(r2[0])} to ${money(r2[1])} to paint outside in ${s.name}, or ${cents(lo)} to ${cents(hi)} per square foot.`,
      `${s.name} painters earn a median ${cents(s.wage)} an hour, ${pct(s.wage)} the national $23.75, and labor is most of the bill.`,
      `Within the state, ${top.name} is the priciest of the big metros and ${low.name} the cheapest.`
    ],
    body, _desc: desc.length, _hub: { name: s.name, slug: slugOf(s), lo, hi, r2 }
  };
});
module.exports = { STATES, SRC, LOCAL, RRP_OWN, ONET, US, LABOR, factor, money, cents, pct };
if (require.main !== module) return;
for (const p of posts) {
  const { _desc, _hub } = p; delete p._desc; delete p._hub;
  if (_desc < 110 || _desc > 160) console.log('DESC LEN', p.slug, _desc);
  fs.writeFileSync(`${SITE}/content/posts/${p.slug}.json`, JSON.stringify(p, null, 2) + '\n');
  p._hub = _hub;
}
fs.writeFileSync(__dirname + '/states-hub.json', JSON.stringify(posts.map(p => p._hub), null, 1));
console.log('wrote', posts.length);
