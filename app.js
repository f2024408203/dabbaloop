const KEY = 'dabbaloop-planner-v1';
const CRITERIA = ['Market demand', 'Feasibility', 'Profit potential', 'Originality'];
const STAGES = ['Idea generation', 'Screening', 'Concept development', 'Commercial feasibility', 'Product development', 'Test marketing', 'Commercialization'];
const FACTORS = {
  Internal: ['Marketing objectives', 'Cost of boxes and washing', 'Marketing mix strategy', 'Organisation (who sets prices)'],
  External: ['Student demand', 'Competitor prices', 'Economy and inflation', 'Food safety rules', 'Water and gas prices']
};
const PRICE_FIELDS = { price: 'Your price per box use', competitor: "Competitor's price (disposable box)", variable: 'Variable cost per use', fixed: 'Fixed cost per month', uses: 'Expected uses per month' };
const DIST = {
  Direct: 'DabbaLoop runs its own counter and return bins on campus. Full control, more staff cost.',
  Indirect: 'Canteens lend and collect the boxes. Faster reach, canteens take a share.',
  Dual: 'Own return bins plus canteen partners. Wider reach, but tracking and pricing must stay consistent.'
};
const defaults = () => ({
  ideas: [
    { id: 1, title: 'DabbaLoop', desc: 'Returnable QR-coded lunch boxes for university canteens', scores: [8, 8, 7, 8] },
    { id: 2, title: 'Canteen pre-order app', desc: 'Order lunch before class and skip the queue', scores: [8, 7, 6, 5] },
    { id: 3, title: 'Notes-and-print locker', desc: 'Send files by phone and collect prints from a campus locker', scores: [7, 6, 7, 6] }
  ],
  weights: [35, 25, 25, 15],
  stages: STAGES.map(() => false),
  pricing: { price: 20, competitor: 30, variable: 8, fixed: 60000, uses: 6000 },
  factors: [],
  dist: 'Dual'
});

function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    return s && Array.isArray(s.ideas) ? { ...defaults(), ...s } : defaults();
  } catch { return defaults(); }
}
let state = load();
let editing = null;
const $ = id => document.getElementById(id);
const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const rs = n => (n < 0 ? '-' : '') + 'Rs ' + Math.abs(Math.round(n)).toLocaleString('en-PK');
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {} };

function total(idea) {
  const sum = state.weights.reduce((a, b) => a + b, 0);
  return sum ? idea.scores.reduce((a, s, i) => a + s * state.weights[i], 0) / sum : 0;
}
const ranked = () => [...state.ideas].sort((a, b) => total(b) - total(a));
function breakEven() {
  const p = state.pricing, margin = p.price - p.variable;
  return margin > 0 ? Math.ceil(p.fixed / margin) : null;
}

function renderIdeas() {
  $('ideaList').innerHTML = state.ideas.map(i => `<div class="card"><b>${esc(i.title)}</b><p>${esc(i.desc)}</p>
    <button data-edit="${i.id}">Edit</button> <button class="ghost" data-del="${i.id}">Delete</button></div>`).join('') || '<p>No ideas yet. Add one above.</p>';
}
function renderWeights() {
  $('weights').innerHTML = CRITERIA.map((c, i) => `<label>${c} weight<input type="number" min="0" max="100" data-weight="${i}" value="${state.weights[i]}"></label>`).join('');
}
function renderScores() {
  $('scoreTable').innerHTML = `<tr><th>Rank</th><th>Idea</th>${CRITERIA.map(c => `<th>${c}</th>`).join('')}<th>Total /10</th></tr>` +
    ranked().map((idea, r) => `<tr><td>${r + 1}</td><td>${esc(idea.title)}</td>${idea.scores.map((s, i) =>
      `<td><input type="number" min="1" max="10" value="${s}" data-score="${idea.id}:${i}" aria-label="${CRITERIA[i]}"></td>`).join('')}<td><b>${total(idea).toFixed(2)}</b></td></tr>`).join('');
}
function renderStages() {
  $('stageList').innerHTML = STAGES.map((s, i) => `<li><label><input type="checkbox" data-stage="${i}" ${state.stages[i] ? 'checked' : ''}> ${s}</label></li>`).join('');
  $('progress').value = state.stages.filter(Boolean).length;
}
function renderPriceInputs() {
  $('priceInputs').innerHTML = Object.entries(PRICE_FIELDS).map(([k, l]) => `<label>${l}<input type="number" min="0" data-price="${k}" value="${state.pricing[k]}"></label>`).join('');
}
function priceText() {
  const p = state.pricing, diff = p.price - p.competitor;
  const compare = !diff ? 'Same price as the competitor.' :
    `${rs(Math.abs(diff))}${p.competitor ? ` (${Math.abs(diff / p.competitor * 100).toFixed(1)}%)` : ''} ${diff > 0 ? 'above' : 'below'} the competitor.`;
  return `${compare} Margin per use: ${rs(p.price - p.variable)}. Monthly profit or loss: ${rs((p.price - p.variable) * p.uses - p.fixed)}.`;
}
function chart() {
  const p = state.pricing, be = breakEven();
  const maxX = Math.max((be || 0) * 1.6, p.uses * 1.2, 100);
  const maxY = Math.max(p.price * maxX, p.fixed + p.variable * maxX, 1);
  const x = v => 70 + v / maxX * 400, y = v => 260 - v / maxY * 230;
  const line = (a, b, color) => `<line x1="${x(0)}" y1="${y(a)}" x2="${x(maxX)}" y2="${y(b)}" stroke="${color}" stroke-width="3"/>`;
  return `<svg viewBox="0 0 490 320" role="img" aria-label="Break-even chart" font-size="12">
    <path d="M70 30V260H470" fill="none" stroke="#666"/>
    ${line(0, p.price * maxX, '#1d7a68')}${line(p.fixed, p.fixed + p.variable * maxX, '#c2562b')}
    ${be !== null ? `<circle cx="${x(be)}" cy="${y(be * p.price)}" r="6" fill="#22201c"/>` : ''}
    <text x="4" y="34">${Math.round(maxY / 1000)}k Rs</text><text x="55" y="264">0</text>
    <text x="470" y="278" text-anchor="end">${Math.round(maxX).toLocaleString()} uses</text>
    <text x="80" y="305" fill="#1d7a68">■ Revenue</text><text x="180" y="305" fill="#c2562b">■ Total cost</text><text x="300" y="305">● Break-even</text></svg>`;
}
const evenText = () => breakEven() === null ? 'No break-even: price must be higher than variable cost.' :
  `Break-even: ${breakEven().toLocaleString()} uses per month (${rs(breakEven() * state.pricing.price)} revenue).`;
function renderChoices() {
  $('factorList').innerHTML = Object.entries(FACTORS).map(([g, list]) => `<div class="card"><h3>${g}</h3>${list.map(f =>
    `<label><input type="checkbox" data-factor="${f}" ${state.factors.includes(f) ? 'checked' : ''}> ${f}</label>`).join('')}</div>`).join('');
  $('distList').innerHTML = Object.entries(DIST).map(([k, d]) => `<label class="card"><input type="radio" name="dist" value="${k}" ${state.dist === k ? 'checked' : ''}> <b>${k}</b><br>${d}</label>`).join('');
}
function renderOutputs() {
  $('priceOut').textContent = priceText();
  $('evenText').textContent = evenText();
  $('chart').innerHTML = chart();
  const top = ranked()[0];
  const done = STAGES.filter((_, i) => state.stages[i]);
  const picked = g => FACTORS[g].filter(f => state.factors.includes(f)).join(', ') || 'None selected';
  $('summaryBody').innerHTML = `
    <h3>${top ? esc(top.title) : 'No idea yet'}</h3><p>${top ? esc(top.desc) + ` (score ${total(top).toFixed(2)}/10)` : ''}</p>
    <p><b>Stages done (${done.length}/7):</b> ${done.join(', ') || 'None yet'}</p>
    <p><b>Pricing:</b> ${rs(state.pricing.price)} per use. ${priceText()}</p>
    <p><b>Internal factors:</b> ${picked('Internal')}<br><b>External factors:</b> ${picked('External')}</p>
    <p><b>Break-even:</b> ${evenText().replace('Break-even: ', '')}</p>
    <p><b>Distribution:</b> ${esc(state.dist)}. ${DIST[state.dist] || ''}</p>`;
}
function update() { save(); renderOutputs(); }
function renderAll() { renderIdeas(); renderWeights(); renderScores(); renderStages(); renderPriceInputs(); renderChoices(); update(); }
function stopEdit() { editing = null; $('ideaForm').reset(); $('saveIdea').textContent = 'Add idea'; $('cancel').hidden = true; }

$('ideaForm').addEventListener('submit', e => {
  e.preventDefault();
  const title = $('ideaTitle').value.trim(), desc = $('ideaDesc').value.trim();
  if (!title) return;
  const found = state.ideas.find(i => i.id === editing);
  if (found) Object.assign(found, { title, desc });
  else state.ideas.push({ id: Date.now(), title, desc, scores: [5, 5, 5, 5] });
  stopEdit(); renderIdeas(); renderScores(); update();
});
$('cancel').onclick = stopEdit;
$('ideaList').addEventListener('click', e => {
  const { edit, del } = e.target.dataset;
  if (edit) {
    const i = state.ideas.find(i => i.id === +edit);
    editing = i.id; $('ideaTitle').value = i.title; $('ideaDesc').value = i.desc;
    $('saveIdea').textContent = 'Save changes'; $('cancel').hidden = false; $('ideaTitle').focus();
  }
  if (del && confirm('Delete this idea?')) {
    state.ideas = state.ideas.filter(i => i.id !== +del);
    stopEdit(); renderIdeas(); renderScores(); update();
  }
});
document.addEventListener('change', e => {
  const t = e.target, d = t.dataset;
  const num = (lo, hi) => Math.min(hi, Math.max(lo, Number(t.value) || 0));
  if (d.weight) { state.weights[d.weight] = t.value = num(0, 100); renderScores(); }
  else if (d.score) { const [id, i] = d.score.split(':'); state.ideas.find(x => x.id === +id).scores[i] = num(1, 10); renderScores(); }
  else if (d.stage) { state.stages[d.stage] = t.checked; $('progress').value = state.stages.filter(Boolean).length; }
  else if (d.price) { state.pricing[d.price] = t.value = num(0, 1e9); }
  else if (d.factor) { state.factors = t.checked ? [...state.factors, d.factor] : state.factors.filter(f => f !== d.factor); }
  else if (t.name === 'dist') state.dist = t.value;
  else return;
  update();
});
$('export').onclick = () => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' }));
  a.download = 'dabbaloop-plan.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};
$('print').onclick = () => window.print();
$('reset').onclick = () => { if (confirm('Reset everything to sample data?')) { state = defaults(); stopEdit(); renderAll(); } };
renderAll();
