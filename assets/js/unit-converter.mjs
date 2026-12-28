const BYTES = { GB: 1e9, TB: 1e12, PB: 1e15, GiB: 2 ** 30, TiB: 2 ** 40, PiB: 2 ** 50 };

export function convertUnits(value, from) {
  const size = String(value ?? '').trim() === '' ? NaN : Number(value);
  if (!Number.isFinite(size) || size < 0 || !BYTES[from]) return null;
  return Object.fromEntries(Object.entries(BYTES).map(([unit, bytes]) => [unit, size * BYTES[from] / bytes]));
}
const show = (value) => value.toLocaleString('en-US', value !== 0 && value < 0.01 ? { maximumSignificantDigits: 3 } : { maximumFractionDigits: value < 100 ? 3 : 2 });

const form = typeof document === 'undefined' ? null : document.querySelector('[data-unit-form]');
if (form) {
  const answer = form.querySelector('[data-unit-answer]'), rows = form.querySelector('[data-unit-rows]');
  const update = () => {
    const from = form.elements.unitFrom.value, result = convertUnits(form.elements.unitValue.value, from);
    if (!result) { answer.textContent = 'Enter a size of 0 or more.'; rows.innerHTML = ''; return; }
    const to = from.includes('i') ? from.replace('i', '') : from.replace('B', 'iB');
    answer.textContent = `${show(result[from])} ${from} = ${show(result[to])} ${to}`;
    rows.innerHTML = [['Decimal', 'GB', 'TB'], ['Binary', 'GiB', 'TiB']].map(([label, small, large]) => `<tr><th scope="row">${label}</th><td>${show(result[small])} ${small}</td><td>${show(result[large])} ${large}</td></tr>`).join('');
  };
  form.addEventListener('submit', (event) => event.preventDefault());
  form.addEventListener('input', update); form.addEventListener('change', update); update();
}
