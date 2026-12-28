import { formatTb as formatLargeTb } from './storage-units.mjs';

const formatTb = (tb) => tb > 0 && tb < 0.1 ? `${(tb * 1000).toFixed(tb < 0.01 ? 1 : 0)} GB` : formatLargeTb(tb);

const number = (input, name, min, max, errors) => {
  const raw = input[name];
  const parsed = raw === null || raw === undefined || String(raw).trim() === '' ? NaN : Number(raw);
  if (!Number.isFinite(parsed) || parsed < min || parsed > max) {
    errors[name] = `Enter a value from ${min} to ${max}.`;
    return 0;
  }
  return parsed;
};
const choice = (input, name, options, errors) => {
  if (options.includes(input[name])) return input[name];
  errors[name] = 'Choose one of the listed options.';
  return options[0];
};
const transferHours = (tb, mbps) => (tb * 8_000_000) / (mbps * 3600);
const trim = (value) => value.toFixed(1).replace(/\.0$/, '');
const duration = (hours) => {
  if (hours >= 48) return `${trim(hours / 24)} days`;
  if (hours >= 1) return `${trim(hours)} ${trim(hours) === '1' ? 'hour' : 'hours'}`;
  const minutes = Math.max(1, Math.round(hours * 60));
  return `${minutes} ${minutes === 1 ? 'minute' : 'minutes'}`;
};
const plural = (count, noun) => `${count} ${noun}${count === 1 ? '' : 's'}`;

// Share of the data that differs after a number of days when a fixed share of
// blocks is rewritten at random each day. It approaches, but never exceeds, 100%.
export const changedShare = (dailyPercent, days) => 1 - (1 - dailyPercent / 100) ** days;

const INTERVALS = [168, 72, 48, 24, 12, 8, 6, 4, 2, 1, 0.5, 0.25];
const intervalLabel = (hours) => hours === 168 ? 'Once a week' : hours === 24 ? 'Once a day' : hours > 24 ? `Every ${hours / 24} days` : hours >= 1 ? `Every ${hours === 1 ? 'hour' : `${hours} hours`}` : `Every ${hours * 60} minutes`;

export function calculateBackup(kind, input) {
  const errors = {};
  const data = number(input, 'data', 0.01, 100000, errors);
  let title, summary, metrics, rows, note;

  if (kind === 'topology') {
    const rate = number(input, 'rate', 0, 100, errors), period = number(input, 'period', 0, 120, errors), copies = number(input, 'copies', 0, 10, errors);
    const separate = choice(input, 'separate', ['yes', 'no'], errors), offsite = choice(input, 'offsite', ['yes', 'no'], errors);
    if (!errors.copies && !Number.isInteger(copies)) errors.copies = 'Enter a whole number of backup copies.';
    if (Object.keys(errors).length) return { errors };
    const history = data * (rate / 100) * period, perCopy = data + history;
    const gaps = [];
    if (copies < 2) gaps.push(`add ${plural(2 - copies, 'backup copy').replace('copys', 'copies')}`);
    if (separate === 'no' || copies === 0) gaps.push('move a copy to a separate device');
    if (offsite === 'no' || copies === 0) gaps.push('keep one copy at another location');
    title = gaps.length ? `${plural(gaps.length, 'gap')} before this is a 3-2-1 plan` : 'This plan meets 3-2-1';
    summary = gaps.length ? `To close it: ${gaps.join('; ')}.` : 'You have three copies on separate devices with one away from the site. The remaining risk is a restore that has never been tested.';
    metrics = [['Total copies', `${copies + 1} of 3`], ['Size of each backup', formatTb(perCopy)], ['All backup storage', formatTb(perCopy * Math.max(copies, 2))]];
    rows = [
      ['3 copies', copies >= 2 ? 'Met' : 'Gap', `The original plus ${plural(copies, 'backup').replace(/^0 backups$/, 'no backups')}`],
      ['2 separate devices', separate === 'yes' && copies ? 'Met' : 'Gap', 'A folder or snapshot on the same device does not count'],
      ['1 offsite', offsite === 'yes' && copies ? 'Met' : 'Gap', 'Covers theft, fire, flood and power events'],
      ['Version history', formatTb(history), `${period} months of changes held in each backup`]
    ];
    note = 'All backup storage is sized for at least two backup copies, because that is what 3-2-1 needs. RAID and snapshots are not counted.';
  } else if (kind === 'architecture') {
    const rate = number(input, 'rate', 0, 100, errors), period = number(input, 'period', 0, 120, errors), download = number(input, 'download', 0.1, 100000, errors), deadline = number(input, 'deadline', 0.5, 8760, errors);
    const site = choice(input, 'site', ['yes', 'no'], errors);
    if (Object.keys(errors).length) return { errors };
    const perCopy = data * (1 + (rate / 100) * period), cloudRestore = transferHours(data, download * 0.8), localRestore = transferHours(data, 800);
    const cloudFits = cloudRestore <= deadline, localFits = localRestore <= deadline;
    const pick = site === 'no' ? 'Local' : cloudFits ? 'Cloud' : 'Hybrid';
    title = pick === 'Local' ? 'A local backup covers these answers' : pick === 'Cloud' ? 'Cloud alone can meet your deadline' : 'Use both: local for speed, offsite for disasters';
    summary = pick === 'Local' ? 'You said the data does not need to survive losing the building, so the fastest restore wins. Revisit this if the data becomes irreplaceable.' : pick === 'Cloud' ? `A full download takes about ${duration(cloudRestore)}, inside your limit of ${duration(deadline)}, and the copy is already offsite.` : `A full download takes about ${duration(cloudRestore)}, which misses your limit of ${duration(deadline)}. A local copy handles everyday restores and the offsite copy handles site loss.`;
    metrics = [['Recommended', pick], ['Cloud restore', duration(cloudRestore)], ['Local restore', duration(localRestore)]];
    rows = [
      ['Local copy', localFits ? 'Meets the deadline' : 'Misses the deadline', `${duration(localRestore)} over 1GbE at 80% efficiency`],
      ['Cloud copy', cloudFits ? 'Meets the deadline' : 'Misses the deadline', `${duration(cloudRestore)} at 80% of ${download} Mbps`],
      ['Size of each copy', formatTb(perCopy), `${formatTb(data)} plus ${period} months of changes`]
    ];
    note = localFits || pick === 'Cloud' ? 'Restore times cover the transfer only. Add time to replace hardware, sign in and check the files.' : 'Even a 1GbE local restore misses this deadline. Restore the most urgent files first, use a faster link, or keep a ready-to-use second system.';
  } else if (kind === 'retention') {
    const rate = number(input, 'rate', 0, 100, errors), daily = number(input, 'daily', 0, 366, errors), weekly = number(input, 'weekly', 0, 260, errors), monthly = number(input, 'monthly', 0, 240, errors), copies = number(input, 'copies', 1, 10, errors);
    if (Object.keys(errors).length) return { errors };
    const cost = (count, days) => count * data * changedShare(rate, days);
    const parts = [cost(daily, 1), cost(weekly, 7), cost(monthly, 30)], history = parts[0] + parts[1] + parts[2], target = data + history;
    title = `Plan ${formatTb(target)} for each backup`;
    summary = `One full copy is ${formatTb(data)}. The ${daily + weekly + monthly} older versions add about ${formatTb(history)} before compression.`;
    metrics = [['Full copy', formatTb(data)], ['Version history', formatTb(history)], [`Total for ${plural(copies, 'backup')}`, formatTb(target * copies)]];
    rows = [
      ['Daily versions', formatTb(parts[0]), `${daily} kept, ${(changedShare(rate, 1) * 100).toFixed(1)}% changed in each`],
      ['Weekly versions', formatTb(parts[1]), `${weekly} kept, ${(changedShare(rate, 7) * 100).toFixed(1)}% changed in each`],
      ['Monthly versions', formatTb(parts[2]), `${monthly} kept, ${(changedShare(rate, 30) * 100).toFixed(1)}% changed in each`]
    ];
    note = 'This is a cautious figure with no compression or deduplication. After a month of real backups, replace the daily change with the growth your backup software reports.';
  } else if (kind === 'snapshot') {
    const rate = number(input, 'rate', 0, 100, errors), days = number(input, 'period', 1, 3650, errors), capacity = number(input, 'capacity', 0.01, 100000, errors);
    if (!errors.capacity && !errors.data && capacity < data) errors.capacity = 'Enter usable capacity at least as large as the live data.';
    if (Object.keys(errors).length) return { errors };
    const held = data * (rate / 100) * days, used = data + held, share = used / capacity * 100, room = capacity * 0.8 - data, safeDays = rate > 0 ? Math.max(0, Math.floor(room / (data * rate / 100))) : Infinity;
    title = share > 100 ? 'Snapshots would fill this volume' : share > 80 ? 'Snapshots push this volume past 80% full' : `Snapshots need about ${formatTb(held)}`;
    summary = `Keeping ${plural(days, 'day')} of snapshots brings the volume to ${share.toFixed(0)}% full.`;
    metrics = [['Held by snapshots', formatTb(held)], ['Live data plus snapshots', formatTb(used)], ['Longest history under 80%', safeDays === Infinity ? 'No limit' : plural(safeDays, 'day')]];
    rows = [
      ['Live data', formatTb(data), 'The files you see today'],
      ['Overwritten and deleted blocks', formatTb(held), `${rate}% of the data each day for ${plural(days, 'day')}`],
      ['Free space left', formatTb(Math.max(0, capacity - used)), share > 80 ? 'Shorten retention or add capacity' : 'Above the 20% working margin']
    ];
    note = 'Snapshots live on the same volume as the data. They undo mistakes, but they are lost with the volume, so keep a separate backup.';
  } else if (kind === 'offsite') {
    const rate = number(input, 'rate', 0, 100, errors), period = number(input, 'period', 0, 120, errors), copies = number(input, 'copies', 1, 10, errors), upload = number(input, 'upload', 0.1, 100000, errors);
    if (Object.keys(errors).length) return { errors };
    const monthlyChange = data * (rate / 100), perCopy = data + monthlyChange * period, seed = transferHours(data, upload * 0.8), update = transferHours(monthlyChange, upload * 0.8);
    title = `Buy ${formatTb(perCopy)} for each offsite copy`;
    summary = `The first upload takes about ${duration(seed)}. After that, each month of changes needs ${update ? `about ${duration(update)}` : 'no upload time'}.`;
    metrics = [['Per offsite copy', formatTb(perCopy)], [`Total for ${plural(copies, 'copy').replace('copys', 'copies')}`, formatTb(perCopy * copies)], ['First upload', duration(seed)]];
    rows = [
      ['Current files', formatTb(data), 'Everything you chose to send offsite'],
      ['Version history', formatTb(monthlyChange * period), `${formatTb(monthlyChange)} a month for ${period} months`],
      ['Monthly upload', update ? duration(update) : 'None', update > 730 ? 'Longer than a month: this link can never catch up' : `At 80% of ${upload} Mbps`]
    ];
    note = seed > 720 ? 'The first upload takes over a month. Send the most important folders first, or carry the first copy on a drive.' : 'Providers may round up small files, charge for deleted data or limit restores. Check those terms before you buy the exact figure.';
  } else if (kind === 'frequency') {
    const rate = number(input, 'rate', 0, 100, errors), limit = number(input, 'period', 0.5, 720, errors), speed = number(input, 'speed', 0.1, 100000, errors);
    if (Object.keys(errors).length) return { errors };
    const jobHours = (interval) => transferHours(data * (rate / 100) * interval / 24, speed);
    const interval = INTERVALS.find((hours) => hours + jobHours(hours) <= limit && jobHours(hours) < hours);
    if (interval === undefined) {
      title = 'This link cannot meet that limit';
      summary = `Changes arrive faster than ${speed} Mbps can copy them within ${duration(limit)}.`;
      metrics = [['Allowed loss', duration(limit)], ['Changes per day', formatTb(data * rate / 100)], ['Copy time per day', duration(jobHours(24))]];
      rows = [['Use a faster path', 'Local target', 'Back up to a device on the same network first'], ['Reduce the data', 'Split by importance', 'Give only critical folders the short interval'], ['Accept more loss', 'Longer limit', 'Write down who agreed to it']];
    } else {
      const job = jobHours(interval), worst = interval + job;
      title = intervalLabel(interval);
      summary = `If the system fails just before a backup finishes, you lose up to ${duration(worst)} of work. Your limit is ${duration(limit)}.`;
      metrics = [['Backup interval', intervalLabel(interval)], ['Each job takes', duration(job)], ['Worst-case loss', duration(worst)]];
      rows = [
        ['Changed data per job', formatTb(data * (rate / 100) * interval / 24), `${rate}% of ${formatTb(data)} changes each day`],
        ['Missed-run alert', `After ${duration(Math.max(worst, interval * 1.5))}`, 'One missed job already uses up the margin'],
        ['Extra backup', 'Before big changes', 'Run one by hand before upgrades, migrations and drive swaps']
      ];
    }
    note = 'Databases and virtual machines need backups that understand the application. Copying their open files on this schedule is not enough.';
  } else if (kind === 'verify') {
    const period = number(input, 'period', 7, 365, errors), copies = number(input, 'copies', 1, 10, errors), speed = number(input, 'speed', 0.1, 100000, errors);
    if (!errors.copies && !Number.isInteger(copies)) errors.copies = 'Enter a whole number of destinations.';
    if (Object.keys(errors).length) return { errors };
    const every = Math.max(1, Math.floor(period / copies)), sample = Math.min(data, Math.max(0.01, data * 0.01)), drill = transferHours(data, speed);
    title = copies === 1 ? `Test a restore every ${plural(every, 'day')}` : `Test one destination every ${plural(every, 'day')}`;
    summary = `That covers ${copies === 1 ? 'your backup' : `all ${copies} destinations`} within ${period} days. A full recovery drill needs about ${duration(drill)} of transfer time.`;
    metrics = [['Sample restore', `${(sample * 1000).toFixed(0)} GB`], ['Sample takes', duration(transferHours(sample, speed))], ['Restores per year', `${Math.floor(365 / every)}`]];
    rows = [
      ['Every day', 'Read the backup report', 'Look for skipped files and low space, not only a success message'],
      [`Every ${plural(every, 'day')}`, 'Sample restore', 'Pick random files, restore them elsewhere, then open them'],
      ['Every 3 months', 'Recovery drill', drill > 24 ? `The full set takes ${duration(drill)}; rehearse the critical part and time it` : `Restore everything to spare storage: ${duration(drill)}`],
      ['After any change', 'Test again', 'New software, keys, drives or passwords can break a restore']
    ];
    note = 'Write down the date, the files, the time taken and who did it. A drill nobody recorded is hard to rely on later.';
  } else if (kind === 'recovery') {
    const speed = number(input, 'speed', 0.1, 100000, errors), minutes = number(input, 'period', 0, 100000, errors);
    if (Object.keys(errors).length) return { errors };
    const transfer = transferHours(data, speed), total = transfer + minutes / 60;
    title = `Allow about ${duration(total)} to recover`;
    summary = `Copying ${formatTb(data)} at ${speed} Mbps takes ${duration(transfer)}. Setup and checks add ${minutes} minutes.`;
    metrics = [['Transfer', duration(transfer)], ['Setup and checks', `${minutes} minutes`], ['Total', duration(total)]];
    rows = [
      ['At double the speed', duration(transfer / 2 + minutes / 60), `${speed * 2} Mbps end to end`],
      ['First 10% of the data', duration(transfer / 10 + minutes / 60), 'Restore urgent files first'],
      ['Largest part', transfer >= minutes / 60 ? 'Transfer time' : 'Setup and checks', transfer >= minutes / 60 ? 'A faster path or a smaller first restore helps most' : 'A written procedure helps more than bandwidth']
    ];
    note = 'Enter the slowest measured speed in the path. Many small files, decryption and provider limits can cut it sharply.';
  } else {
    return { errors: { data: 'Unknown tool.' } };
  }
  return { errors, result: { title, summary, metrics, rows, note } };
}

function render(result) {
  document.querySelector('[data-result-title]').textContent = result.title;
  document.querySelector('[data-result-summary]').textContent = result.summary;
  document.querySelector('[data-result-metrics]').innerHTML = result.metrics.map(([label, value]) => `<div class="metric"><span>${label}</span><strong>${value}</strong></div>`).join('');
  document.querySelector('[data-result-rows]').innerHTML = result.rows.map(([label, value, action]) => `<tr><td>${label}</td><td>${value}</td><td>${action}</td></tr>`).join('');
  document.querySelector('[data-result-note]').textContent = result.note;
  document.querySelector('[data-tool-results]').hidden = false;
}

const form = typeof document === 'undefined' ? null : document.querySelector('[data-backup-form]');
if (form) {
  const results = document.querySelector('[data-tool-results]');
  let calculated = false;
  const clearErrors = () => {
    form.querySelectorAll('[data-error]').forEach((node) => { node.textContent = ''; });
    form.querySelectorAll('[aria-invalid]').forEach((node) => node.removeAttribute('aria-invalid'));
  };
  const recalculate = () => {
    const output = calculateBackup(form.dataset.tool, Object.fromEntries(new FormData(form)));
    clearErrors();
    if (Object.keys(output.errors).length) {
      results.hidden = true;
      Object.entries(output.errors).forEach(([name, message]) => {
        const target = form.querySelector(`[data-error="${name}"]`);
        if (target) { target.textContent = message; target.setAttribute('aria-live', 'polite'); }
        form.elements.namedItem(name)?.setAttribute('aria-invalid', 'true');
      });
      return;
    }
    render(output.result);
  };
  const copyStatus = document.createElement('p');
  copyStatus.className = 'no-print'; copyStatus.setAttribute('role', 'status'); results.append(copyStatus);
  form.addEventListener('submit', (event) => { event.preventDefault(); calculated = true; recalculate(); });
  for (const type of ['input', 'change']) form.addEventListener(type, () => { copyStatus.textContent = ''; if (calculated) recalculate(); });
  document.querySelector('[data-reset-tool]')?.addEventListener('click', () => { form.reset(); calculated = false; results.hidden = true; clearErrors(); copyStatus.textContent = ''; });
  const inputSummary = () => [...form.querySelectorAll('.field')].map((field) => {
    const control = field.querySelector('input, select');
    return `${field.querySelector('label').textContent.trim()}: ${control.selectedOptions ? control.selectedOptions[0].textContent : control.value}`;
  }).join('; ');
  document.querySelector('[data-copy-results]')?.addEventListener('click', async () => {
    if (results.hidden) return;
    const output = [...results.querySelectorAll('.result-card')].map((node) => node.innerText).join('\n');
    try { await navigator.clipboard.writeText(`${document.title}\nInputs: ${inputSummary()}\n${output}\n${location.href}`); copyStatus.textContent = 'Results copied.'; }
    catch { copyStatus.textContent = 'Copy was unavailable; select the results to copy.'; }
  });
  document.querySelector('[data-print-results]')?.addEventListener('click', () => { if (!results.hidden) print(); });
}
