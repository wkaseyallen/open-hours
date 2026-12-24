/* What to do here: first steps for a person, a mayor, a governor, a nation, each with one cheap first call. And what happens when a group of countries acts together. */
(function () {
  'use strict';
  const A = window.OHA, { S, E, D, $, esc, fx, usd, T } = A, base = A.base, lev = id => E.LEVERS.find(l => l.id === id).name, KEY = ['city', 'state', 'nation', 'world'];

  // For each move and each level: what to do, one place that did something like it, and the first call. `us` holds words that only fit American law.
  const M = {
    time: {
      city: ['Put one city service on a 35-hour week at the same pay for a year. Measure the service, then decide.', 'Iceland cut the week from 40 to 35 or 36 hours for about 2,500 public workers from 2015 to 2019. Service held up.', 'Ask the head of human resources which team would volunteer, and what one year would cost.'],
      state: ['Offer every state worker a choice: the next raise, or the same pay for fewer hours.', 'German metalworkers won that choice in 2018: extra pay, or eight more days off.', 'Ask the state personnel office to put both options into the next contract talks.'],
      nation: ['Lower the overtime line by about one hour each year. Work above it stays legal, and costs more.', 'The United States did this once. The line was 44 hours in 1938, 42 in 1939 and 40 in 1940.', 'Ask the labour ministry what a line that is one hour lower would cost in its first year.'],
      world: ['Agree on a shared limit, so that nobody loses by going first.', 'The European Union has had an average limit of 48 hours a week since 1993, with exceptions.', 'Ask three labour ministers who would move if the other two did.'],
      us: { nation: [0, 0, 'Ask the Congressional Budget Office to price a line that is one hour lower. One letter from a committee chair is enough.'] } },
    jobs: {
      city: ['When a big employer must cut, ask it to cut hours for all before jobs for some. Offer help with the paperwork.', 'Germany had about 1.5 million people on short hours in 2009 and 6 million in 2020, instead of out of work.', 'Phone your three largest employers. Ask who decides on layoffs, and tell them that shared work exists.'],
      state: ['Let unemployment insurance pay for shared work, and tell every firm that it can.', 'More than 25 US states have the law. Few firms know.', 'Ask the unemployment office how many firms used it last year, and why not more.'],
      nation: ['Pay part of the lost wage when a firm shares hours instead of firing people.', "Germany's short-time pay helped to hold unemployment almost flat in 2009.", 'Ask the jobs ministry what one saved job cost the last time.'] },
    floor: {
      city: ['Start small: $500 a month for 100 homes, drawn by lot, for two years. First make sure that nobody loses other help.', 'Stockton, California did it from 2019 to 2021.', 'Ask the benefits office which help people could lose, and get that settled in writing first.'],
      state: ['Pay a yearly dividend to every resident from what the state owns together.', 'Alaska has paid one every year since 1982.', 'Ask the treasurer for a list of what the state owns that earns money.'],
      nation: ['Send every person an equal payment each month. Start with children.', 'In 2021 a monthly payment for children cut US child poverty to its lowest level on record. It ended after six months, and poverty jumped back.', 'Ask the tax office how many children it could pay next month with the data it already has.'],
      world: ['Send cash straight to phones in the poorest places first.', 'Kenya and Togo have shown that it can reach people within days.', 'Ask one large charity what share of its money reaches people as cash.'] },
    health: {
      city: ['Open one walk-in clinic for each 30,000 people, with evening hours.', 'About 1,400 community health centers already serve more than 30 million Americans.', 'Ask the nearest community clinic what one more evening a week would cost.'],
      state: ['Sign up everyone who already has a right to health cover.', "Canada's public health cover began in one province, Saskatchewan, in 1962.", 'Ask the health office how many people have a right to cover today and are not signed up.'],
      nation: ['One plan that everyone is in from birth. Doctors stay independent.', 'Taiwan went from 57% covered to more than 90% within a year in 1995.', 'Ask who has no cover today, by age and by place. Start with the largest group.'],
      us: { state: ['Cover everyone the federal rules already let you cover.', 'Forty states have expanded Medicaid.', 'Ask the Medicaid office how many people qualify today and are not signed up.'] } },
    services: {
      city: ['Full-day preschool for every four-year-old whose family wants it.', 'San Antonio pays for thousands of places with an eighth of a cent of sales tax, since 2012.', 'Ask the school superintendent how many four-year-olds are on a waiting list.'],
      state: ['Free childcare for every family that wants it.', 'New Mexico became the first US state to offer it in November 2025.', 'Ask the budget office what the first year costs if you begin with children under three.'],
      nation: ['Guarantee a childcare place at a low flat price, and paid leave to care for parents.', 'Quebec began low-price childcare in 1997. More mothers worked. Quality was uneven.', 'Ask the statistics office how many parents would work more if they had a childcare place.'] },
    fund: {
      city: ['Keep a share in what the city helps to build: fibre, power, land around stations.', "Chattanooga's city-owned network pays its own way, after a $111 million federal grant.", 'Ask the city attorney to write a small share for the city into the next big land deal.'],
      state: ['Put a tenth of the income from oil, land, spectrum and data centers into a fund that nobody can spend.', 'Alaska began in 1976 and North Dakota in 2010.', "Ask the treasurer what last year's income from land and resources was, and what a tenth of it is."],
      nation: ['Take shares, not only taxes, when public money backs AI and robots. Pay the returns out equally.', "Norway's fund owns about 1.5% of the world's listed companies. It pays for public services.", 'Ask who signed the last large grant to a chip or AI firm, and whether it could have been paid in shares.'] },
    land: {
      city: ['Tax the land more and the building less. The total stays the same.', 'Allentown, Pennsylvania has done it since 1997. Building permits rose. Other causes played a part.', 'Ask the tax assessor for one table: land value and building value for each plot. Most offices already have it.'],
      state: ['Pass the law that lets towns tax land and buildings at different rates.', 'Pennsylvania has allowed it for more than a century.', 'Ask the revenue office which towns would use it first. Find one mayor who wants it.'],
      nation: ['Move taxes from wages to land over 12 years.', 'Estonia taxes only the land, not the house on it, but raises little from it.', 'Ask the tax office what all the land in the country is worth.'] },
    debt: { nation: ['Set one rule: debt may not grow faster than the economy, averaged over five years.', 'The United States ran surpluses from 1998 to 2001.', 'Ask the budget office for the first year in which the rule could start.'] },
    homes: {
      city: ['Allow four homes on every plot and drop the parking rules. Answer permits within 30 days.', 'Auckland allowed more homes in 2016, and building roughly doubled.', 'Ask the planning office how many days the last ten permits took.'],
      state: ['Set statewide rules that make apartments near jobs legal.', 'Oregon in 2019 and Montana in 2023 passed them with votes from both parties.', 'Phone a legislator in Oregon or Montana and ask for the text of the bill.'],
      nation: ['Tie transport money to homes that get built.', 'Japan sets zoning nationally, and Tokyo builds far more homes than most big cities.', 'Ask the transport ministry to add one question to the next grant: how many homes will this allow?'] },
    clean: {
      city: ['Put solar and batteries on schools, clinics and water works first, built so that they run when the grid fails.', 'Burlington, Vermont buys or makes as much renewable power as it uses, part of it from wood.', 'Ask the school district for its power bill, and two solar firms for a free quote.'],
      state: ['Decide within a year on every power line, wind farm or solar farm that is ready to build.', 'Iowa gets more than half its power from wind.', 'Ask the utility regulator for the list of waiting projects, with the date each one applied.'],
      nation: ['Build the long lines between regions, and buy clean power in long contracts.', 'Uruguay went to more than 90% renewable power in about ten years.', 'Ask the grid operator which single line would free the most clean power.'],
      world: ['Pay the difference where coal is still cheaper to run.', 'The fund behind the Montreal Protocol did this for the ozone layer, and it worked.', 'Ask one coal country what it would need to close its oldest plant.'] },
    science: {
      state: ['Fund the first two years of ten research groups. Ask for open results.', 'Massachusetts put $1 billion into life science in 2008.', 'Ask your state university which ten ideas just missed their grant.'],
      nation: ['Raise public research step by step to about 3% of the economy. Promise to buy what works before it exists.', 'Promised orders helped to bring a new vaccine in under a year in 2020.', 'Ask the research agency how many top-rated proposals it turned down last year.'],
      world: ['Share the bill for the hardest questions: fusion, ageing, new antibiotics.', 'CERN has done it for physics since 1954.', 'Ask three science ministers for the one project that none of them can pay for alone.'],
      us: { nation: ['Raise public research from about 0.7% to about 3% of the economy. Promise to buy what works before it exists.', 0, 0] } },
    markets: {
      city: ['One page, one fee, one week to start a business.', 'In Estonia and Georgia a firm can be registered in about a day.', 'Try it yourself: start a pretend café and count the forms.'],
      state: ['Accept a work licence from any other state or region.', 'Arizona was first in the US in 2019, and more than 20 states followed.', 'Ask the licensing board how many weeks a nurse who moves here has to wait.'],
      nation: ['Break up what blocks others from competing. Make data and accounts easy to move.', 'Since 2003 Americans can keep their mobile number when they change company.', 'Ask the competition office for the five markets where prices rose fastest.'] },
    bots: {
      city: ['Give the dirtiest jobs to machines first: sewers, waste sorting, night cleaning. Promise that nobody is fired for it.', 'Many cities already inspect their sewers with robots.', 'Ask the crew which job they hate most. Then ask one supplier for a month on trial.'],
      state: ['Lend robots to small firms, with training.', 'The United States has helped small manufacturers through a network of centers since 1988.', 'Ask the nearest technical college which machines stand idle in the evening.'],
      nation: ['Fund machines for work that hurts people: lifting, heat, dust, nights.', 'Japan has paid part of the cost of care robots for years.', 'Ask the work-safety office for the ten jobs with the most back injuries.'] },
    local: {
      city: ['Ask the hospital, the university and the city to buy one tenth more nearby. Start with food and power.', 'Preston in England and Cleveland in Ohio both did it with their largest buyers.', "Ask the hospital's purchasing manager for the ten things it buys most."],
      state: ['Build one shared cold store, mill and repair shop for every region.', 'Vermont has worked on its local food share with a plan like this since 2009.', 'Ask ten farmers what they cannot sell because nobody can store it.'],
      nation: ['List the ten things the country cannot live a month without. Make sure each has two sources.', 'The US chip law of 2022 began this for one of them.', 'Ask the health ministry which medicines ran short last winter.'] },
    world: {
      nation: ['Give {give} of the economy to the world fund, step by step over six years.', 'Norway, Sweden, Denmark and Luxembourg have given more than 0.7%. Almost nobody gives more than 1%.', "Ask the aid office what share of last year's money reached people as cash."],
      world: ['One fund, open books, paid out by need.', 'The vaccine alliance Gavi has helped to reach more than a billion children.', "Ask the World Bank's fund for the poorest countries what it could pay out as cash next year."] },
    share: {
      nation: ['Make research that taxes paid for free to use everywhere.', 'US weather data and GPS signals have been free for decades, and the world runs on them.', 'Ask the patent office which patents the government already owns.'],
      world: ['Pool patents for medicine, clean power and farm tools for poor countries.', 'The Medicines Patent Pool has done this for HIV drugs since 2010.', 'Ask the Medicines Patent Pool which ten medicines it needs most and cannot get.'] },
    community: {
      city: ['Open libraries and school gyms until ten at night. Give them a small budget and let residents run it.', "Helsinki's central library lends tools, rooms and sewing machines. It opened in 2018.", 'Ask the library director what two late nights a week would cost.'],
      state: ['Give everyone a yearly learning account.', 'Singapore has given adults credit for courses since 2016.', 'Ask the community colleges which evening classes are half empty.'],
      nation: ['Pay for evening classes and clubs where there are none.', 'Singapore has given adults credit for courses since 2016.', 'Ask the statistics office where people say they have nobody to turn to.'] }
  };
  // Where the person in the middle lives on less than about $12 a day, other first steps fit better.
  const works = ["India's rural jobs law of 2005 promised 100 days of paid work a year to every rural home that asked."], plots = 'Tanzania did this for whole neighbourhoods in the 1970s. They still have better houses and streets today.', titles = 'Rwanda registered about 10 million plots in about five years, for less than $10 each.', seed = "Brazil's farm research agency, founded in 1973, turned poor savanna soil into farmland.", brac = 'BRAC in Bangladesh has run one-room schools for millions of children.', tools = 'In Bangladesh small rented tractors plough most of the land.';
  const M2 = {
    jobs: {
      city: ['Build small roads and drains with local hands, not big machines.', 'Ethiopia pays millions of people each year for work on terraces, ponds and roads.', 'Ask the works office how much of the road budget goes to wages.'],
      state: ['Offer paid public work in the hungry months: water, roads, trees.', works[0], 'Ask each district for its three most wanted small works.'],
      nation: ['Offer paid public work in the hungry months: water, roads, trees.', works[0], 'Ask each region for its three most wanted small works.'] },
    floor: {
      state: ['Help people onto the list for cash: an identity paper, a phone number, an agent nearby.', 'Kenya pays the poorest homes in its dry north straight to an account.', 'Ask one mobile money firm which villages have no agent.'],
      nation: ['Send cash straight to phones, to the poorest homes first. One list, open to checks.', 'Togo paid people by phone within days in 2020. Ethiopia has supported millions of poor homes every year since 2005.', 'Ask the mobile money firms how many adults have an account, and what they charge to pay all of them.'] },
    health: {
      city: ['Keep the clinic open every day, with the ten basic medicines on the shelf.', "Rwanda's community health insurance covers most of its people.", 'Ask five clinics what ran out last month.'],
      state: ['Keep every clinic stocked with the ten basic medicines.', "Rwanda's community health insurance covers most of its people.", 'Ask five clinics what ran out last month.'],
      nation: ['Train and pay one health worker for every few hundred homes.', 'Ethiopia trained more than 30,000 from 2004 on. Child deaths fell by more than half. Other causes played a part.', "Ask the health ministry how many villages are more than an hour's walk from a clinic."] },
    services: {
      city: ['One safe place for small children near every market.', 'Mobile Creches in India has cared for the children of building workers since 1969.', 'Ask ten market women who looks after their children today.'],
      state: ['One school meal a day, bought from farmers nearby.', 'India cooks lunch for about 100 million school children.', 'Ask ten head teachers how many children come without breakfast.'],
      nation: ['Make school free, and give every pupil one meal a day.', 'Kenya dropped primary school fees in 2003, and more than a million extra children came.', 'Ask ten head teachers what parents still have to pay.'] },
    fund: {
      state: ['Publish what every mine and forest pays, and keep a share for the people who live there.', 'Ghana sends part of its mining royalties back to the places where the mines are.', 'Ask the largest mine what it paid last year, and to whom.'],
      nation: ['Put part of the money from mines, oil and licences into a fund with open books.', 'Botswana has saved part of its diamond income since 1994.', 'Ask the treasury for one page: what mining paid last year, and where it went.'] },
    land: {
      city: ['Give every plot a number and a paper. Then tax land lightly, and spend the money on the street outside.', titles, 'Ask the land office how many plots have no paper. Begin with one street.'],
      state: ['Make a land paper cheap: one visit, one low fee.', titles, 'Ask the land office what a title costs today, with every fee and every trip.'] },
    homes: {
      city: ['Mark out plots with water, drains and streets before people build.', plots, 'Ask the water company where one pipe could be made longer this year.'],
      state: ['Buy land at the edge of growing towns early, and mark out plots with water and streets.', plots, 'Ask the three fastest-growing towns where people will build next year.'],
      nation: ['Pay for water, drains and streets first. People build the houses.', plots, 'Ask which town grows fastest, and where its new streets will be.'] },
    clean: {
      city: ['Put solar and a battery on every clinic and water pump first.', 'Clinics without grid power across Africa already keep vaccines cold with solar fridges.', 'Ask the clinic what happens to the vaccines when the power fails.'],
      state: ['Let small solar grids sell power legally.', 'Nigeria and Tanzania have clear rules for small grids.', 'Ask the regulator how long the last permit took.'],
      nation: ['Bring sun to homes the grid has not reached. Let people pay a little at a time, by phone.', 'Bangladesh put solar power into about 4 million homes.', 'Ask the power ministry which villages will not get the grid in the next five years.'] },
    science: {
      state: ['Put one trial field in every district, where farmers can see new seed grow.', seed, 'Ask the nearest farm college what it has ready that nobody plants yet.'],
      nation: ['Pay for better seed for local soils and local weather.', seed, 'Ask the farm research station what it has ready that farmers do not use yet.'] },
    markets: {
      city: ['Give street traders a legal place, one small fee and a receipt.', 'India passed a law to protect street traders in 2014.', 'Ask ten traders what they paid last week, and to whom.'],
      state: ['Take away road blocks and local fees on the way to market.', 'One shared border post at Busia, between Kenya and Uganda, cut the wait for trucks.', 'Ride one truck to market and write down every stop.'],
      nation: ['One day, one form and one low fee to start a business, on a phone.', 'In Rwanda and Georgia it takes about a day. Kenya let a phone company move money in 2007, and most adults now use it.', 'Try it: start a small shop on paper and count the offices you must visit.'] },
    bots: {
      city: ['Let people rent small machines by the hour.', tools, 'Ask one owner of a machine what he needs to serve the next village.'],
      state: ['Help young people buy one machine and rent it out by the hour.', tools, 'Ask one bank what it would need to lend for 50 small tractors.'],
      nation: ['Drop the import tax on small pumps, tractors and tools.', tools, 'Ask customs what a small tractor costs before and after the fees.'] },
    local: {
      city: ['Build one dry, shared store next to the market.', 'Airtight bags keep grain free of insects across Africa, without poison.', 'Ask five farmers how much they threw away last year.'],
      state: ['Lend farmers money against grain in a store, so that they need not sell when prices are lowest.', 'In a trial in Kenya, farmers with such a loan earned more.', 'Ask one bank and one store owner to try it with 50 farmers.'],
      nation: ['Cut what is lost after the harvest: airtight bags, dry stores, better seed.', 'Malawi gave out coupons for seed and fertilizer from 2005, and harvests rose. Good rain helped, and it was costly.', 'Ask the grain board how much is lost between field and market.'] },
    share: {
      nation: ['Use what is already free: seeds, licences for medicines, school books.', 'Makers of cheap HIV drugs can use licences from the Medicines Patent Pool, open since 2010.', 'Ask the medicines office which free licences the country does not use yet.'] },
    world: { nation: ['Get ready to receive: open books, and one list of who needs help.', 'Rich countries decide how much comes. This part decides whether it arrives.', 'Ask the treasury how long the last foreign grant took to reach a village.'] },
    community: {
      city: ['Open the school in the evening for adults who want to read, count or learn a trade.', brac, 'Ask one head teacher for the key and one evening a week.'],
      state: ['Use local radio for classes.', 'Kenya taught by radio when its schools closed in 2020.', 'Ask the station manager for a free half hour each day.'],
      nation: ['Open schools in the evening for adults.', brac, 'Ask how many adults cannot read, by district.'] }
  };
  const N2 = { jobs: 'Paid public work', floor: 'Cash to phones', health: 'Clinics and health workers', services: 'School and school meals', fund: 'A fund from mines and oil', land: 'A paper for every plot', homes: 'Plots with water and streets', clean: 'Sun beyond the grid', science: 'Better seed', markets: 'A business in one day', bots: 'Small machines for rent', local: 'Dry stores and seed', share: 'Free know-how', world: 'Ready for the world fund', community: 'Evening classes' };
  const ME = [
    ['Ask for time at your next raise', 'Ask for fewer hours as part of the raise. Asking together is safer in most private jobs, not in all.', 'In the 2022 trial in Britain, 61 firms tried a four-day week. Most kept it.', 'Before you ask, phone whoever handles pay. Ask what happens to your health cover, pension and contract with fewer hours.'],
    ['Count your hours once', () => `Write down one week: paid work, travel, chores, rest. In this model a person with a job here has about ${fx(A.at(A.plan, 'free', 2026))} free hours a week.`, 'Many countries ask a few thousand people to do this each year. The numbers for free time come from them.', 'Start tomorrow morning, on paper. Then compare it on the page Your own home.'],
    ['Buy one thing you need often from close by', 'Food or power first. In this model two or three of about ten local moves bring over 80% of the gain.', 'Preston in England did it with its hospital and its university. A home can do it with one weekly order.', 'Phone one farm or market nearby and ask the price of one weekly box.'],
    ['Go to one planning meeting and say what you want built', 'Few people come, so one voice counts. Homes near jobs can cut rent and travel, but it takes years.', 'Auckland allowed more homes in 2016, and building roughly doubled.', 'Phone the planning office and ask for the date of the next open meeting.'],
    ['Own something together', 'A credit union, a co-op, a shared solar roof, a tool library.', 'More than four in ten Americans belong to a credit union.', 'Ask the nearest credit union what it takes to join.']];
  const ME2 = [
    ['Save together', 'Ten to thirty neighbours put in a little each week and lend to each other.', 'Savings groups like this have millions of members across Africa.', 'Ask one neighbour who already belongs to a group how it is run.'],
    ['Ask for the help that already exists', 'Cash support, health cover and school meals often go unused because nobody told people.', 'Togo paid people by phone in 2020. Those who had signed up got it within days.', 'Ask at the clinic which lists your home can be on.'],
    ['Keep the harvest dry', 'One airtight bag keeps grain free of insects for months, without poison.', 'Farmers across West and East Africa use them.', 'Ask at the farm shop what one airtight bag costs.'],
    ['Get the paper for your plot', 'With a paper it is harder to be sent away, and easier to borrow.', 'Rwanda registered about 10 million plots in about five years.', 'Ask the land office for the full price, with every fee.'],
    ['Keep each child in school one more year', 'People with more school earn more, almost everywhere.', 'Kenya dropped primary school fees in 2003, and more than a million extra children came.', 'Ask the head teacher what would keep the child there.']];

  const ROLE = [['me', 'Me'], ['city', 'My town or county'], ['state', 'My state'], ['nation', 'My country'], ['world', 'Countries together']], ROLE2 = { city: 'My town or district', state: 'My region' };
  let role = null, job = 0, last = null;
  const guess = () => { const l = A.levelOf(); return l === 'county' || S.place.startsWith('my-') ? 'city' : l; };
  const roleNow = () => { if (!role || role.at !== S.place) role = { at: S.place, r: guess() }; return role.r; };
  const land = () => S.place === 'WLD' ? 'WLD' : A.parent(S.place), poorer = () => A.at(A.path, 'med', 2026, land()) < 12, isUS = () => land() === 'USA';
  const words = (id, r) => { const a = (poorer() && r !== 'world' && M2[id] && M2[id][r]) || (M[id] || {})[r]; if (!a) return null; const u = isUS() && (M[id].us || {})[r]; const us = isUS() ? s => s.replace(/(labour|jobs) ministry/g, 'labor department').replace(/ministry/g, 'department') : s => s; return a.map((t, i) => i === 1 ? (u && u[i]) || t : us(((u && u[i]) || t).replace('{give}', fx(2 * (A.L.world || 0), 1) + '%'))); };

  const called = (id, r) => poorer() && r !== 'world' && M2[id] && M2[id][r] ? N2[id] : lev(id), dial = (id, r) => called(id, r) === lev(id) ? '' : `<p class="mut dial">In the model: the dial "${esc(lev(id))}"</p>`;

  // ---- what each move is worth here. The model runs once with the whole plan, and once more for each move without this level's part of it. ---------
  const span = v => { const a = Math.abs(v), m = Math.round(a * 12); return a >= 1.45 ? `${fx(a, a < 10 && Math.abs(a - Math.round(a)) > .15 ? 1 : 0)} years` : m >= 11 && m <= 13 ? 'about 1 year' : m >= 1 ? `${m} month${m > 1 ? 's' : ''}` : 'a few weeks'; };
  const people = m => m >= .95 ? `${fx(m, m < 9.95 ? 1 : 0)} million` : fx(m >= .01 ? Math.round(m * 100) * 1e4 : Math.max(100, Math.round(m * 1e4) * 100));
  const rankMemo = {}, idsFor = r => E.LEVERS.map(l => l.id).filter(i => (A.L[i] || 0) > .02 && (r === 'world' ? i === 'world' || i === 'share' : E.WHO[i][KEY.indexOf(r)] >= .05) && words(i, r) && !(i === 'debt' && !isUS()) && !(i === 'world' && r === 'nation' && S.place !== 'WLD' && E.pick(A.path, land(), 'ypc', 12) < 25000));
  A.rank = (r, step) => {
    const id = S.place, k = KEY.indexOf(r), home = land(), key = JSON.stringify([id, r, A.L, S.P, A.opts({})]); if (rankMemo[key]) return rankMemo[key];
    const then = q => E.pick(A.path, id, q, 22), alone = r !== 'world' && A.eta == null && id !== 'WLD';                                                   // a place that does not get there: count only what it can do by itself
    const goal = r === 'world' ? 'w' : A.eta != null ? 'a' : then('p3') >= .5 ? 'p3' : then('p8') >= .5 ? 'p8' : 'half', part = i => r === 'world' ? 1 : E.WHO[i][k], ids = idsFor(r);
    const cut = a => { const L = Object.assign({}, A.L); for (const i of a) L[i] *= 1 - part(i); return L; }, o = alone ? { scope: [home] } : {}, pop = id === 'WLD' ? A.base.reduce((a, c) => a + c.pop[22], 0) : A.rec().pop[22];
    const val = (q, all) => goal === 'a' ? (q.a == null ? Infinity : q.a - all.a) : goal === 'w' ? q.w - all.w : (q[goal] - all[goal]) * pop / 100;
    const run = (async () => {
      const out = await A.ask({ do: 'rank', id, L: A.L, o, list: [A.L].concat(ids.map(i => cut([i]))) }, step ? p => step(ids[p[0] - 1]) : null), all = out[0];
      const rows = ids.map((i, n) => ({ id: i, v: val(out[n + 1], all), q: out[n + 1] })), must = rows.filter(q => q.v === Infinity), sum = rows.filter(q => q.v > 0 && q.v < Infinity).reduce((a, q) => a + q.v, 0);
      rows.forEach(q => { q.part = q.v === Infinity ? 1 : sum > 0 ? q.v / sum : 0; q.also = also(q.q, all, goal); });
      const show = must.concat(rows.filter(q => q.v < Infinity && q.part >= .0095).sort((a, b) => b.v - a.v)), left = rows.filter(q => !show.includes(q)).sort((a, b) => b.also.good.length - a.also.good.length);
      const none = show.length ? (await A.ask({ do: 'rank', id, L: A.L, o, list: [cut(show.map(q => q.id))] }))[0] : all;
      return { id, r, goal, alone, home, all, none, show, left, total: val(none, all), of: ids.length, pop };
    })(); rankMemo[key] = run; run.catch(() => { delete rankMemo[key]; }); return run;
  };
  // the other things a move changes in 2047, good and bad, when they are big enough to matter
  function also(q, a, goal) {
    const m0 = E.pick(A.path, S.place, 'med', 0) * 365, rich = goal === 'a' || goal === 'half', num = (v, d) => fx(Math.abs(v), d), L = [
      [(a.med - q.med) / (m0 * .012), v => `${usd(Math.abs(a.med - q.med))} a year ${v > 0 ? 'more' : 'less'} for the person in the middle`],
      [goal === 'p3' || goal === 'w' || rich ? 0 : (q.p3 - a.p3) / .3, v => `${num(q.p3 - a.p3, 1)} in 100 ${v > 0 ? 'fewer' : 'more'} people on less than $3 a day`],
      [goal === 'a' ? (q.half - a.half) / .25 : 0, v => `${num(q.half - a.half, 1)} in 100 ${v > 0 ? 'fewer' : 'more'} people below half of today's typical income`],
      [(a.le - q.le) / .15, v => `lives ${num(a.le - q.le, 1)} years ${v > 0 ? 'longer' : 'shorter'}`],
      [(q.co2 - a.co2) / Math.max(.05, .06 * a.co2), v => `${num(q.co2 - a.co2, 1)} tonnes ${v > 0 ? 'less' : 'more'} CO2 a person`],
      [(a.S - q.S) / .04, v => `happiness ${v > 0 ? 'up' : 'down'} by ${num(a.S - q.S, 2)} on a scale of 10`],
      [isUS() && S.place === 'USA' ? (q.debt - a.debt) / 4 : 0, v => `the national debt ${num(q.debt - a.debt)} points ${v > 0 ? 'lower' : 'higher'}`],
      [goal === 'w' ? 0 : (q.w - a.w) / 4, v => `${num(q.w - a.w)} million ${v > 0 ? 'fewer' : 'more'} people in the world on less than $3 a day`]].filter(x => Math.abs(x[0]) >= 1).sort((x, y) => Math.abs(y[0]) - Math.abs(x[0]));
    return { good: L.filter(x => x[0] > 0).map(x => x[1](x[0])), bad: L.filter(x => x[0] < 0).map(x => x[1](x[0])) };
  }
  const LINE = { p3: 'on less than $3 a day', w: 'on less than $3 a day', p8: 'on less than $8.30 a day', half: "below half of 2025's typical income" };
  const worth = (R, v) => R.goal === 'a' ? `${span(v)} closer` : `${people(v)} fewer people ${LINE[R.goal]}`;
  const head = R => { const n = R.show.length, w = n === 1 ? 'This brings' : 'Together these bring', key = t => `<b class="key-n">${t}</b>`; if (!n) return 'None of these moves the number we count here';
    if (R.goal === 'a') return R.none.a == null ? `${w} the <span class="nb">${S.goal}-hour</span> home by ${key(A.yr(R.all.a))}` : `${R.r === 'city' || R.r === 'state' ? `If every ${R.r === 'city' ? 'town' : isUS() ? 'state' : 'region'} did ${n === 1 ? 'this' : 'these'}, the` : `${w} the`} <span class="nb">${S.goal}-hour</span> home ${R.r === 'city' || R.r === 'state' ? 'would come' : ''} ${key(span(R.total))} ${R.r === 'city' || R.r === 'state' ? 'sooner' : 'closer'}`;
    return `${n === 1 ? 'This means' : 'Together these mean'} ${key(people(R.total))} fewer people ${LINE[R.goal]} in 2047`; };
  const under = R => {
    const nm = A.nameOf(R.id), P = v => fx(v, v < 10 ? 1 : 0) + '%', s = [];
    if (R.goal === 'a') { s.push(R.none.a == null ? 'Without them it does not come before 2080.' : `Without them it comes in ${A.yr(R.none.a)}, with them in ${A.yr(R.all.a)}.`); if (R.r === 'city' || R.r === 'state') { const t = R.r === 'city' ? 'town' : isUS() ? 'state' : 'region'; s.push(`One ${t} alone makes life better here. It does not move the date. The moves overlap, so together they bring less than the sum of the parts.`); } }
    else if (R.goal === 'w') s.push(`${fx(R.all.w)} million people in place of ${fx(R.none.w)} million.`);
    else { s.push(`${A.cap(nm)} does not get every home to ${S.goal} hours by 2080. So this list counts ${R.goal === 'half' ? 'people left behind' : 'poverty'}: ${P(R.all[R.goal])} of people ${LINE[R.goal]}, in place of ${P(R.none[R.goal])}.`); if (R.alone) { const e = E.pick(A.plan, R.id, R.goal, 22); s.push(`That is ${A.nameOf(R.home)} acting alone.${e < R.all[R.goal] - .15 ? ` If every country acts, it is ${P(e)}.` : ''}`); } }
    return s.join(' '); };
  const callOf = t => `<p class="call"><b>First call</b>${esc(t)}</p>`;
  const whoIs = r => { const nm = A.nameOf(S.place), us = isUS(), l = A.levelOf(), w = S.place === 'WLD'; return { city: w ? 'any mayor' : us ? `a mayor or county board${l === 'county' || S.place.startsWith('my-') ? ' in ' + nm : ''}` : `a mayor or district council in ${nm}`, state: us ? `a governor and legislature${l === 'state' ? ' in ' + nm : ''}` : w ? 'any region or province' : `a region or province of ${nm}`, nation: `the government of ${w ? 'any country' : A.nameOf(land())}`, world: 'countries acting together' }[r]; };
  const row = (big, sub, w, h, a, extra, k) => `<article class="mv"${k ? ` data-k="${k}"` : ''}><div class="gain"><b>${big}</b>${w == null ? '' : `<i style="width:${Math.max(2, w * 100)}%"></i>`}<span>${sub}</span></div><div><h3>${esc(h)}</h3><p>${esc(a[0])}</p>${extra || ''}</div><div>${callOf(a[2])}<p class="mut">${esc(a[1])}</p></div></article>`;
  const ready = ok => { $('mvC').disabled = $('mvD').disabled = !ok; };

  async function moves() {
    const r = roleNow(), me = ++job, poor = poorer(); $('mvR').innerHTML = ROLE.map(q => `<button data-role="${q[0]}" aria-pressed="${r === q[0]}">${!isUS() && ROLE2[q[0]] || q[1]}</button>`).join(''); $('mvO').innerHTML = ''; last = null;
    if (r === 'me') {
      const L = (poor ? ME2 : ME).map(q => [q[0], typeof q[1] === 'function' ? q[1]() : q[1], q[2], q[3]]); $('mvK').textContent = 'What one person can do first'; $('mvH').textContent = 'Five things. None of them needs a law'; $('mvP').innerHTML = 'The model cannot count what one person adds. <a href="#you">See what the plan means for your own home.</a>';
      $('mvL').innerHTML = L.map(q => `<article class="mv me"><div><h3>${esc(q[0])}</h3><p>${esc(q[1])}</p></div><div>${callOf(q[3])}<p class="mut">${esc(q[2])}</p></div></article>`).join(''); $('mvN').textContent = 'This is general information. It is not advice about your job, your health cover or your money.'; last = { t: 'Five things one person can do', s: '', L }; ready(true); return; }
    ready(false); $('mvK').textContent = `What ${whoIs(r)} can do first`; $('mvH').textContent = 'Working out what each move is worth here'; $('mvP').textContent = 'The model runs the plan again without each one.'; $('mvN').textContent = '';
    const names = idsFor(r); $('mvL').innerHTML = names.map(i => row('…', '', null, called(i, r), words(i, r), '', i)).join('');
    if (!names.length) { $('mvH').textContent = 'Nothing is switched on for this level'; $('mvP').innerHTML = 'Turn up some <a href="#plan">dials</a>, or let this level act.'; return; }
    let R; try { R = await A.rank(r, i => { const e = me === job && i && document.querySelector(`#mvL [data-k="${i}"]`); e && e.classList.add('done'); }); } catch (e) { return; } if (me !== job || A.view !== 'moves') return;
    let law = ''; if (r === 'nation' && R.goal === 'a' && (A.L.time || 0) > .3) { const q = [2030, 2035, 2040, 2045, 2050, 2055].map(y => [y, A.limitAt(y, land())]).filter(q => q[1] < 120); if (q.length) law = `<table class="law"><caption>As a rule for homes: the longest week at normal pay, in hours</caption><tr>${q.map(x => `<th scope="col">${x[0]}</th>`).join('')}</tr><tr>${q.map(x => `<td>${fx(x[1])}</td>`).join('')}</tr></table>`; }
    $('mvH').innerHTML = head(R); $('mvP').textContent = under(R); const mx = Math.max(.0001, ...R.show.filter(q => q.v < Infinity).map(q => q.part));
    const TR = isUS() && (r === 'state' || r === 'nation') && R.goal === 'a' && window.OpenWork ? [r === 'state' ? ['Open 4% more training places for teachers, nurses and carers every year, planned four years ahead.', 'US health degrees grew 6% a year from 2001 to 2022. Teaching degrees fell by 15%.', 'Ask the state university how many more student teachers it could take, and what each one costs.'] : ['Pay for 4% more training places for teachers, nurses and carers every year, starting by 2030.', 'US health degrees grew 6% a year from 2001 to 2022. Teaching degrees fell by 15%.', 'Ask the Department of Labor which 20 jobs will be shortest of people in 2040.']] : [];
    const near = L => r === 'city' || r === 'state' ? L.filter(x => !/people in the world/.test(x)) : L; $('mvL').innerHTML = TR.map(a => row('First', 'Without it, schools have nobody for 24 of every 100 hours in 2061', null, 'Train the people', a, '<p class="mut fx">About $140 billion a year at the peak, for the whole country. <a href="#jobs">See the count, job by job.</a></p>')).join('') + R.show.map(q => { const a = words(q.id, r), g = near(q.also.good)[0], b = near(q.also.bad)[0], ex = (q.id === 'time' ? law : '') + dial(q.id, r) + (g || b ? `<p class="mut fx">${g ? `Also: ${esc(g)}.` : ''}${b ? ` ${g ? 'But' : 'The other side:'} ${esc(b)}.` : ''}</p>` : ''); return q.v === Infinity ? row('First', 'Without this one the goal does not come by 2080', null, called(q.id, r), a, ex) : row(R.goal === 'a' ? A.cap(span(q.v)) : `${fx(q.part * 100)}%`, R.goal === 'a' ? `sooner, on its own. ${fx(q.part * 100)}% of the effect` : `of the effect. ${A.cap(worth(R, q.v))}`, q.part / mx, called(q.id, r), a, ex); }).join('');
    const n = R.left.length, one = n === 1, rest = !poor && (r === 'world' || r === 'city') ? E.LEVERS.map(l => l.id).filter(i => M[i] && M[i][r] && !(E.WHO[i][KEY.indexOf(r)] >= .05) && (A.L[i] || 0) > .02) : [];
    $('mvO').innerHTML = (n ? `<h3 class="lefth">${n} move${one ? ' was' : 's were'} left out: ${one ? 'it does' : 'they do'} not ${R.goal === 'a' ? 'bring the date closer' : 'bring that number down'}. What ${one ? 'it does' : 'they do'} instead</h3><div class="leftl">${R.left.map(q => `<div><b>${esc(called(q.id, r))}</b><span>${near(q.also.good).length ? esc(near(q.also.good).slice(0, 2).map(A.cap).join('. ')) + '.' : 'No clear gain that this model can see.'}</span></div>`).join('')}</div>` : '') + (rest.length ? `<h3 class="lefth">Also worth trying. The model has no number for these at this level</h3><div class="leftl">${rest.map(i => `<div><b>${esc(M[i][r][0])}</b><span>${esc(M[i][r][1])}</span></div>`).join('')}</div>` : '');
    $('mvN').textContent = `Percent: the share of what the moves on this list add, counted one at a time. All other effects are for 2047. ${poor ? 'These steps are chosen for places where the person in the middle lives on less than $12 a day. ' : ''}The places named here did something similar, not the same.`;
    last = { t: $('mvH').textContent, s: $('mvP').textContent, L: TR.map(a => ['Train the people (first)', a[0], a[1], a[2]]).concat(R.show.map(q => { const a = words(q.id, r); return [`${called(q.id, r)} (${q.v === Infinity ? 'first' : fx(q.part * 100) + '%, ' + worth(R, q.v)})`, a[0], a[1], a[2]]; })) }; ready(true);
  }
  A.views.moves = moves; Object.assign(A, { roleNow, guess, words, lev: called, whoIs, span, poorer, land });

  // ---- countries together: nobody acts, only this group, everyone but the high-income countries, everyone ---------------------------------------------
  const G = { 'African Union': 'DZA AGO BEN BWA BFA BDI CPV CMR CAF TCD COM COD COG CIV DJI EGY GNQ ERI SWZ ETH GAB GMB GHA GIN GNB KEN LSO LBR LBY MDG MWI MLI MRT MUS MAR MOZ NAM NER NGA RWA STP SEN SYC SLE SOM ZAF SSD SDN TZA TGO TUN UGA ZMB ZWE', 'European Union': 'AUT BEL BGR HRV CYP CZE DNK EST FIN FRA DEU GRC HUN IRL ITA LVA LTU LUX MLT NLD POL PRT ROU SVK SVN ESP SWE', ASEAN: 'BRN KHM IDN LAO MYS MMR PHL SGP THA TLS VNM', G7: 'CAN FRA DEU ITA JPN GBR USA', G20: 'ARG AUS BRA CAN CHN FRA DEU IND IDN ITA JPN MEX RUS SAU ZAF KOR TUR GBR USA', BRICS: 'BRA RUS IND CHN ZAF EGY ETH IRN ARE IDN', 'North America': 'USA CAN MEX', 'South Asia': 'AFG BGD BTN IND MDV NPL PAK LKA', 'Latin America': 'ARG BLZ BOL BRA CHL COL CRI CUB DOM ECU SLV GTM GUY HTI HND JAM MEX NIC PAN PRY PER SUR TTO URY VEN' }, ALL = { 'African Union': 55 };
  for (const k in G) { const n = G[k].split(' '); ALL[k] = ALL[k] || n.length; G[k] = n.filter(i => base.some(c => c.id === i)); } const rest = base.filter(c => c.g !== 'high_income').map(c => c.id), THEN = [2032, 2037, 2047];
  let at0 = null, grp = '', set = new Set(), yr = 2037, who = 'world', turn = 0; const runs = {};
  const seg = (el, list, on, k) => { $(el).innerHTML = list.map(q => `<button data-${k}="${q[0]}" aria-pressed="${q[0] === on}">${esc(q[1])}</button>`).join(''); }; A.seg = seg;
  const label = () => { const n = id => A.nameOf(id); return grp === 'alone' ? n([...set][0]) : grp === 'Your group' ? 'this group' : ['G7', 'G20', 'BRICS', 'ASEAN'].includes(grp) ? (grp[0] === 'G' ? 'the ' : '') + grp : ['African Union', 'European Union'].includes(grp) ? 'the ' + grp : grp; };
  const runFor = k => { if (k === 'none') return A.path; if (k === 'world') return A.plan; const ids = k === 'rest' ? rest : [...set].sort(), key = JSON.stringify([ids, A.L, S.P, A.opts({})]); return runs[key] || (runs[key] = E.run(base, A.L, S.P, A.opts({ scope: ids }))); };
  // who pays into the world fund in a year, and who gets it, in billions of dollars at world prices
  function fund(r, ids, y) {
    const t = T(y), wt = r === A.path ? 0 : (A.L.world || 0) * Math.min(1, (y - 2026) / 6), dol = (s, k) => s.out.Y[k] * 1.13 / s.c.px, S1 = r.S.filter(s => !s.c.sub), w = S1.map(s => ids && !ids.includes(s.c.id) ? 0 : wt * .02 * E.clamp((s.out.ypc[t] - 25000) / 30000, 0, 1) * dol(s, t)), W = w.reduce((a, b) => a + b, 0), pool = r === A.path ? 0 : r.world.pool[t];
    const pay = S1.map((s, i) => ({ id: s.c.id, n: s.c.n, v: W > 0 ? pool * w[i] / W : 0, sh: W > 0 ? pool * w[i] / W / dol(s, t) * 100 : 0 })).filter(q => q.v > .005), get = S1.map(s => ({ id: s.c.id, n: s.c.n, v: s.out.inv[t] / 100 * dol(s, t - 1), sh: s.out.inv[t] })).filter(q => q.v > .005), by = a => a.sort((x, z) => z.v - x.v); return { pay: by(pay), get: by(get), in: pool, out: get.reduce((a, q) => a + q.v, 0) };
  } A.fund = fund;
  const B$ = v => `$${fx(v, v < 9.95 ? 1 : 0)} billion`;
  function together() {
    if (at0 !== S.place) { at0 = S.place; grp = S.place === 'WLD' ? 'African Union' : 'alone'; set = new Set(grp === 'alone' ? [A.parent(S.place)] : G[grp]); } const solo = S.place === 'WLD' ? null : A.parent(S.place), me = ++turn;
    $('tgG').innerHTML = (solo ? `<button data-grp="alone" aria-pressed="${grp === 'alone'}">${esc(base.find(c => c.id === solo).n)} alone</button>` : '') + Object.keys(G).map(k => `<button data-grp="${k}" aria-pressed="${grp === k}">${k}</button>`).join('') + (grp === 'Your group' ? '<button aria-pressed="true">Your group</button>' : ''); if (!$('tgDL').childElementCount) $('tgDL').innerHTML = base.map(c => `<option value="${esc(c.n)}">`).join('');
    seg('tgY', THEN.map(y => [y, String(y)]), yr, 'tgy'); const pop = [...set].reduce((a, i) => a + base.find(c => c.id === i).pop[0], 0); $('tgC').textContent = `${set.size}${ALL[grp] > set.size ? ` of its ${ALL[grp]}` : ''} countr${set.size === 1 ? 'y' : 'ies'}, ${fx(pop, pop < 10 ? 1 : 0)} million people`; A.back && A.back.set({ ids: [...set], year: yr });
    const cold = !['set', 'rest'].every(k => { const ids = k === 'rest' ? rest : [...set].sort(); return runs[JSON.stringify([ids, A.L, S.P, A.opts({})])]; }); table(cold); if (cold) setTimeout(() => { if (me !== turn || A.view !== 'together') return; runFor('set'); runFor('rest'); table(false); }, 30);
  }
  function table(wait) {
    const nm = label(), t = T(yr), inn = c => set.has(c.id), KS = ['none', 'set', 'rest', 'world'], R = Object.fromEntries(KS.map(k => [k, wait && (k === 'set' || k === 'rest') ? null : runFor(k)])), g = (r, k, q) => E.pick(r, inn, k, q), popAt = q => [...set].reduce((a, i) => a + base.find(c => c.id === i).pop[q], 0), p3 = (r, q) => g(r, 'p3', q) * popAt(q) / 100;
    const there = r => { let a = 0, b = 0; for (const i of set) { const c = base.find(x => x.id === i), e = E.arrive(r, i, S.goal); b += c.pop[55]; if (e != null) a += c.pop[55]; } return a / b * 100; }, M1 = v => v < .05 ? 'none' : v < 1 ? fx(Math.round(v * 100) * 1e4) : fx(v, v < 99.95 ? 1 : 0) + ' M';
    const W = [['People on less than $3 a day', p3, M1], ['Hours of paid work a home', (r, q) => g(r, 'home', q), v => fx(v, 1)], ['Middle person spends, a year', (r, q) => g(r, 'med', q) * 365, usd], ['Years of life', (r, q) => g(r, 'le', q), v => fx(v, 1)], ['Happiness, 0 to 10', (r, q) => g(r, 'S', q), v => fx(v, 1)], [`People in places where every home is at ${S.goal} hours by 2080`, (r, q) => q === 1 ? 0 : there(r), v => fx(v) + '%']];
    const rows = W.map(w => [w[0], w[2], w[1](A.path, 1), ...KS.map(k => R[k] ? w[1](R[k], t) : null)]).filter(q => !(q.slice(2).every(v => v == null || v < (/^People in places/.test(q[0]) ? .5 : .05))));
    $('tgT').innerHTML = `<thead><tr><th></th><th>Now</th><th>Nobody acts<small>${yr}</small></th><th class="hi">Only ${esc(nm)}<small>${yr}</small></th><th>Everyone but high-income countries<small>${yr}</small></th><th>Everyone<small>${yr}</small></th></tr></thead><tbody>` + rows.map(q => `<tr><th scope="row">${q[0]}</th>${q.slice(2).map((v, i) => `<td${i === 2 ? ' class="hi"' : ''}>${v == null ? '…' : q[1](v)}</td>`).join('')}</tr>`).join('') + '</tbody>';
    const N = p3(R.none, t), O = R.set ? p3(R.set, t) : null, all = p3(R.world, t), H = k => g(R[k], 'home', t), X = A.cap(nm), poor = N / popAt(t) > .02;
    if (O == null) $('tgH').textContent = `What ${nm} can do, alone and with others`; else if (poor && N - O > .1) $('tgH').innerHTML = `Alone, ${esc(nm)} could take <b class="key-n">${people(N - O)}</b> people out of extreme poverty by ${yr}`; else if (H('none') - H('set') > 1) $('tgH').innerHTML = `Alone, ${esc(nm)} could cut paid work to <b class="key-n">${fx(H('set'), 1)} hours</b> a home by ${yr}`; else $('tgH').textContent = `Alone, ${nm} changes little by ${yr}`;
    $('tgP').textContent = poor && O != null ? `With everyone acting it is ${people(Math.max(0, N - all))}. ${N - all > N - O + .1 ? 'The rest needs other countries.' : 'Other countries add little here.'}` : O != null && H('none') - H('set') > 1 ? `Nobody acts: ${fx(H('none'), 1)} hours. Everyone acts: ${fx(H('world'), 1)} hours.` : 'The same years, run four times: nobody acts, this group alone, everyone but the high-income countries, and everyone.';
    $('tgN').textContent = `"High-income" follows the World Bank: ${base.length - rest.length} of the ${base.length} countries here. "Now" is 2025, the last year with data. Everyone uses the dials you have open.`;
    // the world fund
    seg('tgS', [['world', 'If everyone acts'], ['set', `If only ${nm} ${grp === 'alone' || nm.startsWith('the ') || grp === 'ASEAN' || grp === 'BRICS' ? 'acts' : 'act'}`], ['rest', 'If the high-income countries stay out']], who, 'tgs'); if (!R[who]) return; const F = fund(R[who], who === 'world' ? null : who === 'set' ? [...set] : rest, yr), sum = a => a.filter(q => set.has(q.id)).reduce((x, q) => x + q.v, 0), P = sum(F.pay), V = sum(F.get), plural = !(grp === 'alone' || nm.startsWith('the ') || nm === 'this group' || grp === 'ASEAN' || grp === 'BRICS'), s = plural ? '' : 's';
    $('tgF').innerHTML = P > .05 && V > .05 ? `${esc(X)} pay${s} ${B$(P)} into the world fund in ${yr} and receive${s} ${B$(V)}` : P > .05 ? `${esc(X)} pay${s} ${B$(P)} into the world fund in ${yr}` : V > .05 ? `${esc(X)} receive${s} ${B$(V)} from the world fund in ${yr}` : `Nothing goes to or from ${esc(nm)} in ${yr}`;
    $('tgFP').textContent = F.in < .05 ? 'Nobody here is rich enough to pay into a fund. Countries begin to pay when they make about $25,000 a person a year.' : `All payers together: ${B$(F.in)} that year. The model assumes that a fifth is lost on the way. ${B$(F.out)} arrives, from what was paid the year before.`;
    const bars = (a, h, none) => { const top = a.slice(0, 8), more = a.slice(8).filter(q => set.has(q.id)).slice(0, 3), left = a.length - top.length - more.length; return `<h3>${h}</h3>` + (a.length ? top.concat(more).map(q => `<div class="fb${set.has(q.id) ? ' f' : ''}"><span>${esc(q.n)}</span><em>$${fx(q.v, q.v < 9.95 ? 1 : 0)} B<small>${fx(q.sh, 1)}% of its economy</small></em><i style="width:${q.v / a[0].v * 100}%"></i></div>`).join('') + (left > 0 ? `<p class="cf">and ${left} more</p>` : '') : `<p class="cf">${none}</p>`); };
    $('tgA').innerHTML = bars(F.pay, 'Pays in', 'Nobody.'); $('tgB').innerHTML = bars(F.get, 'Receives', 'Nobody.');
  }
  A.views.together = together; A.groups = G; A.groupTo = k => { if (!G[k]) return; at0 = S.place; grp = k; set = new Set(G[k]); if (A.view === 'together') together(); };
  document.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset, back = q => { const n = document.querySelector(q); n && n.focus({ preventScroll: true }); };
    if (d.role) { role = { at: S.place, r: d.role }; moves(); back(`[data-role="${d.role}"]`); } if (d.grp) { grp = d.grp; set = new Set(grp === 'alone' ? [A.parent(S.place)] : G[grp]); together(); back(`[data-grp="${d.grp}"]`); } if (d.tgy) { yr = +d.tgy; together(); back(`[data-tgy="${d.tgy}"]`); } if (d.tgs) { who = d.tgs; table(false); back(`[data-tgs="${d.tgs}"]`); }
    if (b.id === 'mvD') print(); if (b.id === 'mvC' && last) A.copy([$('mvK').textContent, last.t, last.s, '', ...last.L.map((q, i) => `${i + 1}. ${q[0]}\n${q[1]}\nFirst call: ${q[3]}\n${q[2]}\n`), A.cite()].filter(q => q != null).join('\n'), b);
  });
  document.addEventListener('change', e => { if (e.target.id !== 'tgI') return; const v = e.target.value.trim().toLowerCase(), c = base.find(q => q.n.toLowerCase() === v); if (!c) { if (v) $('tgC').textContent = `No country called "${e.target.value.trim()}" here.`; return; } set.has(c.id) ? set.delete(c.id) : set.add(c.id); if (!set.size) set.add(c.id); grp = 'Your group'; e.target.value = ''; together(); $('tgI').focus(); });
})();
