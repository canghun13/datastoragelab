const num = (value) => Number(value);
const finite = (value) => Number.isFinite(value);
const provided = (value) => value !== null && value !== undefined && String(value).trim() !== '';
export const validatePositiveNumber = (value, label = 'Value', minimum = 0) => provided(value) && finite(num(value)) && num(value) > minimum ? '' : `${label} must be greater than ${minimum}.`;
export const normalizeCapacityToGB = (value, unit = 'GB') => unit === 'TB' ? num(value) * 1000 : num(value);
export const normalizeEnduranceToTBW = (value, unit = 'TBW') => unit === 'PBW' ? num(value) * 1000 : num(value);
export const normalizeExistingWritesToTBW = (value, unit = 'TB') => unit === 'PB' ? num(value) * 1000 : num(value);
export const tbwToDwpd = (tbw, capacityGB, years) => num(tbw) * 1000 / (num(capacityGB) * 365 * num(years));
export const dwpdToTbw = (dwpd, capacityGB, years) => num(dwpd) * num(capacityGB) * 365 * num(years) / 1000;
export const dwpdToGBPerDay = (dwpd, capacityGB) => num(dwpd) * num(capacityGB);
export const calculateEffectiveWrites = (logicalGBDay, waf) => num(logicalGBDay) * num(waf);
export const calculateRequiredTBW = (effectiveGBDay, years) => num(effectiveGBDay) * 365 * num(years) / 1000;
export const calculateYearsToRating = (remainingTBW, effectiveGBDay) => effectiveGBDay > 0 ? num(remainingTBW) * 1000 / (num(effectiveGBDay) * 365) : null;
export const calculateEnduranceMargin = (remainingTBW, requiredTBW) => requiredTBW > 0 ? num(remainingTBW) / num(requiredTBW) : null;
export const distributeWritesPerDrive = (totalGBDay, layout, drives, shares = []) => {
  if (layout === 'single' || layout === 'mirror') return Array(Math.max(1, drives)).fill(num(totalGBDay));
  if (layout === 'custom') return shares.map((share) => num(totalGBDay) * num(share) / 100);
  return Array(Math.max(1, drives)).fill(num(totalGBDay) / num(drives));
};
export const nvmeDataUnitsToTB = (units) => num(units) * 512000 / 1e12;
export const calculateMeasuredWriteRate = (previousTB, currentTB, days) => (num(currentTB) - num(previousTB)) / num(days);
export const calculateThresholdDate = (days, now = Date.now()) => {
  if (!finite(days) || days < 0) return null;
  const date = new Date(now + days * 86400000);
  return finite(date.getTime()) ? date : null;
};
export const formatWriteVolume = (tb) => finite(tb) ? `${tb >= 1 ? tb.toLocaleString(undefined, { maximumFractionDigits: 2 }) + ' TB' : (tb * 1000).toLocaleString(undefined, { maximumFractionDigits: 1 }) + ' GB'}` : 'Not available';
export const formatDuration = (years) => years === null ? 'Write evidence required' : finite(years) ? `${years.toLocaleString(undefined, { maximumFractionDigits: 1 })} years` : 'Not available';
const status = (margin) => margin >= 1.25 ? 'Pass' : margin >= 1 ? 'Marginal' : 'Insufficient';
const clean = (input, key, label, minimum = 0) => validatePositiveNumber(input[key], label, minimum);
const validateReserve = (value) => provided(value) && finite(num(value)) && num(value) >= 0 && num(value) <= 80 ? '' : 'Enter a reserve from 0% to 80%; use an explicit 0 for no reserve.';

export function calculateLifespan(input) {
  const errors = ['capacity','rated','warranty','writes','low','base','high','horizon','reserve'].reduce((all, key) => ({ ...all, ...(clean(input, key, key === 'rated' ? 'Rated endurance' : key, key === 'writes' || key === 'reserve' ? -1 : 0) ? { [key]: clean(input, key, key, key === 'writes' || key === 'reserve' ? -1 : 0) } : {}) }), {});
  if (input.writes === null || input.writes === undefined || String(input.writes).trim() === '' || !finite(num(input.writes)) || num(input.writes) < 0) errors.writes = 'Enter a measured or planned write rate of 0 GB/day or greater.';
  if (num(input.low) < 1 || num(input.base) < 1 || num(input.high) < 1) errors.base = 'Each WAF scenario must be at least 1.';
  if (num(input.low) > num(input.base) || num(input.base) > num(input.high)) errors.base = 'Use Low WAF ≤ Base WAF ≤ High WAF.';
  const reserveError = validateReserve(input.reserve); if (reserveError) errors.reserve = reserveError;
  const rated = normalizeEnduranceToTBW(input.rated, input.enduranceUnit);
  const existing = normalizeExistingWritesToTBW(input.existing ?? 0, input.existingUnit);
  if (!finite(rated)) errors.rated = 'Rated endurance exceeds the supported numeric range.';
  if (!finite(existing) || existing < 0) errors.existing = 'Existing writes must be a finite number of 0 or greater.';
  if (existing >= rated) errors.existing = 'Endurance exhausted: existing writes meet or exceed rated TBW.';
  if (Object.keys(errors).length) return { errors };
  const capacity = normalizeCapacityToGB(input.capacity, input.capacityUnit);
  const remaining = rated - existing;
  const usable = remaining * (1 - num(input.reserve) / 100);
  const scenarios = ['low','base','high'].map((name) => {
    const effective = calculateEffectiveWrites(input.writes, input[name]);
    const required = calculateRequiredTBW(effective, input.horizon);
    return { name, effective, required, years: calculateYearsToRating(usable, effective), margin: calculateEnduranceMargin(usable, required), headroom: usable - required };
  });
  const base = scenarios[1];
  if (scenarios.some(s => ![s.effective, s.required, s.headroom].every(finite) || (s.years !== null && !finite(s.years)) || (s.margin !== null && !finite(s.margin)))) return { errors: { writes: 'These values exceed the supported numeric range. Reduce the workload or planning horizon.' } };
  return { result: { rated, remaining, usable, simpleYears: calculateYearsToRating(remaining, num(input.writes)), scenarios, ratedDwpd: tbwToDwpd(rated, capacity, input.warranty), actualDwpd: base.effective / capacity, maxLogical: usable * 1000 / (365 * num(input.warranty) * num(input.base)), status: base.margin === null ? 'No write-rate forecast' : status(base.margin) } };
}
export function calculateConverter(input) {
  const errors = {};
  ['capacity','years','value'].forEach((key) => { const error = clean(input, key, key === 'value' ? 'Source value' : key, 0); if (error) errors[key] = error; });
  if (input.waf && num(input.waf) < 1) errors.waf = 'WAF must be at least 1.';
  if (Object.keys(errors).length) return { errors };
  const capacity = normalizeCapacityToGB(input.capacity, input.capacityUnit), years = num(input.years), source = input.metric;
  let tbw = source === 'TBW' ? num(input.value) : source === 'PBW' ? num(input.value) * 1000 : source === 'DWPD' ? dwpdToTbw(input.value, capacity, years) : num(input.value) * 365 * years / 1000;
  const dwpd = tbwToDwpd(tbw, capacity, years), gbDay = dwpdToGBPerDay(dwpd, capacity);
  return { result: { tbw, pbw: tbw / 1000, dwpd, gbDay, tbYear: tbw / years, full: tbw * 1000 / capacity, logical: input.waf ? gbDay / num(input.waf) : null } };
}
export function calculateCache(input) {
  const errors = {};
  ['drives','capacity','rated','waf','years','reserve'].forEach((key) => { const error = clean(input, key, key, key === 'reserve' ? -1 : 0); if (error) errors[key] = error; });
  if (num(input.waf) < 1) errors.waf = 'WAF must be at least 1.';
  const reserveError = validateReserve(input.reserve); if (reserveError) errors.reserve = reserveError;
  const logical = input.mode === 'measured' ? num(input.measured) : num(input.ingest) * num(input.cachePercent) / 100;
  if (!(logical > 0)) errors.measured = 'Enter a write rate above zero.';
  const shares = input.layout === 'custom' ? String(input.shares || '').split(',').map(Number) : [];
  if (input.layout === 'custom' && (shares.length !== num(input.drives) || shares.some((x) => !finite(x) || x < 0) || Math.abs(shares.reduce((a,b)=>a+b,0)-100) > .01)) errors.shares = 'Custom shares must match drive count and total 100%.';
  if (Object.keys(errors).length) return { errors };
  const capacity = normalizeCapacityToGB(input.capacity, input.capacityUnit), rated = normalizeEnduranceToTBW(input.rated, input.enduranceUnit), existing = normalizeExistingWritesToTBW(input.existing || 0, input.existingUnit);
  const per = distributeWritesPerDrive(logical, input.layout, num(input.drives), shares).reduce((most, value) => Math.max(most, value), 0), effective = calculateEffectiveWrites(per, input.waf), required = calculateRequiredTBW(effective, input.years) / (1 - num(input.reserve) / 100), remaining = rated - existing;
  if (existing >= rated) return { errors: { existing: 'Endurance exhausted: existing writes meet or exceed rated TBW.' } };
  return { result: { logical, per, effective, required, dwpd: required * 1000 / (capacity * 365 * num(input.years)), years: calculateYearsToRating(remaining, effective), margin: calculateEnduranceMargin(remaining, required), status: status(calculateEnduranceMargin(remaining, required)) } };
}
export function calculateVm(input) {
  const errors = {};
  ['vms','perVm','containers','logs','snapshots','copies','capacity','rated','waf','years'].forEach((key) => { const error = clean(input, key, key, key === 'vms' || key === 'perVm' || key === 'containers' || key === 'logs' || key === 'snapshots' ? -1 : 0); if (error) errors[key] = error; });
  if (!Number.isInteger(num(input.vms))) errors.vms = 'VM count must be a whole number.';
  if (num(input.copies) < 1 || num(input.waf) < 1) errors.copies = 'Copy multiplier and WAF must be at least 1.';
  const shares = String(input.shares || '100').split(',').map(Number); if (shares.some((x) => !finite(x) || x < 0) || Math.abs(shares.reduce((a,b)=>a+b,0)-100) > .01) errors.shares = 'Drive shares must total 100%.';
  const vm = num(input.vms) * num(input.perVm), total = vm + num(input.containers) + num(input.logs) + num(input.snapshots); if (!(total > 0)) errors.logs = 'At least one workload must write data.';
  if (Object.keys(errors).length) return { errors };
  const capacity = normalizeCapacityToGB(input.capacity, input.capacityUnit), rated = normalizeEnduranceToTBW(input.rated, input.enduranceUnit), existing = normalizeExistingWritesToTBW(input.existing || 0, input.existingUnit);
  if (existing >= rated) return { errors: { existing: 'Endurance exhausted: existing writes meet or exceed rated TBW.' } };
  const per = total * num(input.copies) * Math.max(...shares) / 100, effective = per * num(input.waf), required = calculateRequiredTBW(effective, input.years), remaining = rated - existing, margin = calculateEnduranceMargin(remaining, required);
  return { result: { vm, total, per, effective, required, dwpd: required * 1000 / (capacity * 365 * num(input.years)), margin, largest: [['VMs',vm],['Containers',num(input.containers)],['Database and logs',num(input.logs)],['Snapshots',num(input.snapshots)]].sort((a,b)=>b[1]-a[1])[0][0], status: status(margin) } };
}
// One reading only: health %, total writes and power-on time since new.
export function calculateHealth(input) {
  const errors = {};
  const read = (key, min, max) => { const value = provided(input[key]) ? num(input[key]) : NaN; if (!finite(value) || value < min || value > max) errors[key] = `Enter a value from ${min} to ${max}.`; return value; };
  const health = read('health', 0, 100), written = read('written', 0.001, 1000000), hours = read('hours', 1, 1000000), perDay = read('perDay', 0.1, 24), ratedInput = read('rated', 0.001, 1000000);
  if (Object.keys(errors).length) return { errors };
  const rated = normalizeEnduranceToTBW(ratedInput, input.enduranceUnit), days = hours / perDay, daily = written * 1000 / days, used = 100 - health;
  const healthYears = used > 0 ? days * health / used / 365 : null;
  const ratingYears = Math.max(0, rated - written) * 1000 / daily / 365;
  return { result: { days, daily, used, rated, ratingUsed: written / rated * 100, healthYears, ratingYears,
    projected: used > 0 ? written / (used / 100) : null, years: healthYears === null ? ratingYears : Math.min(healthYears, ratingYears), limit: healthYears !== null && healthYears < ratingYears ? 'health' : 'rating' } };
}

// Spare flash as a share of the space you can use, the way drive makers quote it.
export function calculateOverprovisioning(input) {
  const errors = {};
  const read = (key, min, max) => { const value = provided(input[key]) ? num(input[key]) : NaN; if (!finite(value) || value < min || value > max) errors[key] = `Enter a value from ${min} to ${max}.`; return value; };
  const flash = read('flash', 1, 1000000), usable = read('usable', 1, 1000000), target = read('target', 0, 200), data = read('data', 0, 1000000);
  if (!errors.flash && !errors.usable && usable > flash) errors.usable = 'Usable size cannot be larger than the flash inside the drive.';
  if (Object.keys(errors).length) return { errors };
  const builtIn = (flash - usable) / usable * 100, partition = Math.min(usable, flash / (1 + target / 100)), leave = usable - partition;
  return { result: { builtIn, partition, leave, leaveShare: leave / usable * 100, final: (flash - partition) / partition * 100, room: partition - data, met: builtIn >= target, fits: data <= partition } };
}
export function calculateRemaining(input) {
  const errors = {};
  ['rated','capacity','previous','current','days','threshold','growth','lead'].forEach((key) => { const error = clean(input, key, key, key === 'growth' || key === 'lead' ? -1 : 0); if (error) errors[key] = error; });
  if (num(input.threshold) > 100) errors.threshold = 'Threshold cannot exceed 100%.';
  if (num(input.current) < num(input.previous)) errors.current = 'Counter reset or unit mismatch: current value is lower.';
  if (provided(input.smart) && (!finite(num(input.smart)) || num(input.smart) < 0 || num(input.smart) > 255)) errors.smart = 'SMART Percentage Used must be 0–255.';
  if (num(input.growth) < 0) errors.growth = 'Expected write growth cannot be negative.';
  if (num(input.lead) < 0) errors.lead = 'Replacement preparation lead cannot be negative.';
  if (Object.keys(errors).length) return { errors };
  const rated = normalizeEnduranceToTBW(input.rated, input.enduranceUnit), capacity = normalizeCapacityToGB(input.capacity, input.capacityUnit);
  if (!finite(rated)) return { errors: { rated: 'Rated endurance exceeds the supported numeric range.' } };
  if (!finite(capacity)) return { errors: { capacity: 'Capacity exceeds the supported numeric range.' } };
  const previous = input.unit === 'units' ? nvmeDataUnitsToTB(input.previous) : num(input.previous);
  const current = input.unit === 'units' ? nvmeDataUnitsToTB(input.current) : num(input.current);
  if (!finite(previous)) return { errors: { previous: 'Previous counter exceeds the supported numeric range.' } };
  if (!finite(current)) return { errors: { current: 'Current counter exceeds the supported numeric range.' } };
  const measured = calculateMeasuredWriteRate(previous, current, input.days);
  const future = measured * (1 + num(input.growth) / 100);
  const dwpd = measured * 1000 / capacity, usage = current / rated * 100;
  if (![measured, future, dwpd, usage].every(finite)) return { errors: { current: 'These values exceed the supported numeric range for the write rate or utilization.' } };
  const remaining = rated * (num(input.threshold) / 100) - current;
  const reached = remaining <= 0;
  const days = reached ? 0 : future > 0 ? remaining / future : null;
  const prepareNow = reached || (days !== null && days <= num(input.lead));
  const now = Date.now();
  return { result: { measured, future, dwpd, usage, remaining, days,
    date: reached ? null : calculateThresholdDate(days, now),
    prepare: prepareNow || days === null ? null : calculateThresholdDate(days - num(input.lead), now),
    prepareNow, reached, exceeded: current > rated, smart: provided(input.smart) ? num(input.smart) : null } };
}

function renderRemaining(node, result) {
  const amount = (value) => value.toLocaleString(undefined, value !== 0 && Math.abs(value) < .01
    ? { maximumSignificantDigits: 3 } : { maximumFractionDigits: 2 });
  const date = (value) => value?.toLocaleDateString('en-US', { dateStyle: 'medium' }) ?? 'Outside supported date range';
  const rows = [
    ['Measured host writes', `${amount(result.measured)} TB/day`],
    ['Projected host writes', `${amount(result.future)} TB/day`],
    ['Measured drive writes per day', `${amount(result.dwpd)} DWPD`],
    ['Rated TBW used (host writes ÷ rated TBW)', `${amount(result.usage)}%`],
    ['SMART Percentage Used (device-reported)', result.smart === null ? 'Not entered' : `${amount(result.smart)}%`],
    ['Write allowance to planning threshold', result.remaining < 0
      ? `Exceeded by ${amount(-result.remaining)} TB` : `${amount(result.remaining)} TB`],
    ['Time to planning threshold', result.reached ? 'Already reached' : result.days === null ? 'No measured write rate'
      : finite(result.days) ? `${amount(result.days)} days` : 'Outside supported range'],
    ['Estimated threshold date', result.reached ? 'Already reached at current reading' : result.days === null ? 'Not projected' : date(result.date)],
    ['Preparation review date', result.prepareNow ? 'Review now' : result.days === null ? 'Not projected' : date(result.prepare)]
  ];
  node.querySelector('[data-result-title]').textContent = result.reached ? 'Planning threshold reached'
    : result.days === null ? 'No threshold-date forecast' : 'Write trend and planning dates';
  node.querySelector('[data-result-summary]').textContent = `${result.exceeded ? 'Current host writes exceed the rated TBW. ' : ''}Rated TBW used and SMART Percentage Used are separate measures. Planning dates assume the current reading is from today and are not failure predictions.`;
  node.querySelector('[data-result-rows]').replaceChildren(...rows.map(([label, value]) => {
    const row = document.createElement('tr'), heading = document.createElement('th'), cell = document.createElement('td');
    heading.scope = 'row'; heading.textContent = label; cell.textContent = value;
    row.append(heading, cell); return row;
  }));
  node.hidden = false;
}

export function labeledRows(result, type) {
  const amount = (value, unit) => Number.isFinite(value) ? `${value.toLocaleString('en-US', value !== 0 && Math.abs(value) < .01 ? { maximumSignificantDigits: 3 } : { maximumFractionDigits: 2 })}${unit}` : 'Not available';
  const span = (years) => years === null ? 'Not measurable yet' : years > 50 ? 'More than 50 years' : years < 1 ? amount(years * 12, ' months') : amount(years, ' years');
  if (type === 'health') return [
    ['Average writes since new', amount(result.daily, ' GB/day')], ['Time in use so far', span(result.days / 365)],
    ['Life the drive reports as used', amount(result.used, '%')], ['Share of the TBW rating used', amount(result.ratingUsed, '%')],
    ['Time left by reported health', span(result.healthYears)], ['Time left by TBW rating', span(result.ratingYears)],
    ['Total writes when health reaches 0%', result.projected === null ? 'Not measurable yet' : amount(result.projected, ' TB')]
  ];
  if (type === 'overprovisioning') return [
    ['Spare space now', amount(result.builtIn, '%')], ['Partition size to use', amount(result.partition, ' GB')],
    ['Leave unpartitioned', amount(result.leave, ' GB')], ['Share of the drive you give up', amount(result.leaveShare, '%')],
    ['Spare space after', amount(result.final, '%')], [result.fits ? 'Room left for new files' : 'Files that do not fit', amount(Math.abs(result.room), ' GB')]
  ];
  if (type === 'converter') return [
    ['Total writes covered', amount(result.tbw, ' TBW')], ['Same figure in PBW', amount(result.pbw, ' PBW')],
    ['Drive writes per day', amount(result.dwpd, ' DWPD')], ['Write budget per day', amount(result.gbDay, ' GB')],
    ['Write budget per year', amount(result.tbYear, ' TB')], ['Full-drive writes in total', amount(result.full, '')],
    ...(result.logical === null ? [] : [['Daily budget after WAF', amount(result.logical, ' GB')]])
  ];
  const shared = [
    ['Busiest drive, before WAF', amount(result.per, ' GB/day')], ['Busiest drive, after WAF', amount(result.effective, ' GB/day')],
    [type === 'cache' ? 'TBW rating needed, with reserve' : 'TBW rating needed', amount(result.required, ' TBW')],
    ['Same need as DWPD', amount(result.dwpd, ' DWPD')], ['Remaining rating ÷ need', amount(result.margin, '×')]
  ];
  return type === 'cache'
    ? [['Writes reaching the cache', amount(result.logical, ' GB/day')], ...shared, ['Time to the full rating', amount(result.years, ' years')]]
    : [['Writes from VMs', amount(result.vm, ' GB/day')], ['Writes from all sources', amount(result.total, ' GB/day')], ['Largest source', result.largest], ...shared];
}

// Plain first answer for tools whose question is "how long" or "how much".
export function headline(result, type) {
  const fixed = (value, digits = 1) => value.toLocaleString('en-US', { maximumFractionDigits: digits });
  if (type === 'lifespan' && result.simpleYears !== null) return [`${result.simpleYears > 50 ? 'More than 50' : `About ${fixed(result.simpleYears)}`} years to reach ${fixed(result.rated, 2)} TBW`, `This is the plain answer: remaining rating ÷ daily writes. With your reserve and the base write factor, the outlook is “${result.status}”. The table shows all three cases.`];
  if (type === 'health') {
    if (result.used >= 100) return ['The drive reports no life left', 'Copy your data now and replace the drive. It may keep working for a while, but do not plan on it.'];
    if (result.ratingUsed >= 100) return ['Past its TBW rating', 'The warranty no longer covers wear. Many drives go on working, but keep a current backup and plan the replacement.'];
    const text = result.years > 50 ? 'More than 50 years' : result.years < 1 ? `About ${fixed(result.years * 12)} months` : `About ${fixed(result.years)} years`;
    return [`${text} left at this pace`, result.healthYears === null ? 'Health is still 100%, so this uses the TBW rating only. Check again after the figure drops.' : result.limit === 'health' ? 'The health figure runs out before the TBW rating, so it sets the estimate.' : 'The TBW rating runs out before the health figure, so it sets the estimate.'];
  }
  if (type === 'overprovisioning') {
    if (!result.fits) return ['Your files need more room', `The target leaves ${fixed(result.partition, 0)} GB for files. Lower the target or choose a larger drive.`];
    return result.met ? ['The drive already meets your target', 'You do not need to leave extra space unpartitioned.'] : [`Leave ${fixed(result.leave, 0)} GB unpartitioned`, `Make the partition ${fixed(result.partition, 0)} GB. The controller can treat the rest as spare space.`];
  }
  return null;
}

const render = (node, result, type) => {
  if (type === 'remaining') return renderRemaining(node, result);
  const rows = type === 'lifespan' ? result.scenarios.map((s) => `<tr><th>${s.name} WAF</th><td>${formatDuration(s.years)}</td><td>${formatWriteVolume(s.required)}</td><td>${s.margin === null ? 'Not applicable' : s.margin.toFixed(2) + '×'}</td></tr>`).join('') : labeledRows(result, type).map(([label, value]) => `<tr><th scope="row">${label}</th><td>${value}</td></tr>`).join('');
  const simple = headline(result, type);
  node.hidden = false; node.querySelector('[data-result-title]').textContent = result.status ? `${result.status} endurance outlook` : 'Converted endurance metrics'; node.querySelector('[data-result-summary]').textContent = result.exceeded ? 'Current writes exceed the rated TBW. Treat the estimate as a planning warning, not a physical failure prediction.' : type === 'lifespan' ? `Reserve retains ${(result.remaining - result.usable).toLocaleString(undefined,{maximumFractionDigits:2})} TB; results compare each scenario with ${result.usable.toLocaleString(undefined,{maximumFractionDigits:2})} TB of usable endurance.` : 'Results use decimal GB and TB. Review measured writes and vendor documentation before purchase or replacement.'; node.querySelector('[data-result-rows]').innerHTML = rows;
  if (simple) { node.querySelector('[data-result-title]').textContent = simple[0]; node.querySelector('[data-result-summary]').textContent = simple[1]; }
  if (type === 'lifespan' && result.scenarios[1].margin === null) {
    node.querySelector('[data-result-title]').textContent = 'No write-rate forecast';
    node.querySelector('[data-result-summary]').textContent = `At 0 GB/day, the modeled write requirement is 0 TB and usable endurance remains ${result.usable.toLocaleString(undefined,{maximumFractionDigits:2})} TB. A finite threshold date and endurance margin cannot be calculated. Enter a positive measured rate to forecast; zero writes do not imply an unlimited physical lifespan.`;
  }
};
const unitFactor = (unit, kind) => kind === 'capacity' ? (unit === 'TB' ? 1000 : 1) : (unit === 'PBW' || unit === 'PB' ? 1000 : 1);
const createUnitSelect = (name, options, value, label) => {
  const select = document.createElement('select'); select.name = name; select.setAttribute('aria-label', label); select.className = 'ssd-unit-select';
  options.forEach((option) => { const node = document.createElement('option'); node.value = option; node.textContent = option; node.selected = option === value; select.append(node); });
  return select;
};
function enhanceSsdInputs(form) {
  const units = [
    ['capacity', 'capacityUnit', ['GB','TB'], 'GB', 'capacity'],
    ['rated', 'enduranceUnit', ['TBW','PBW'], 'TBW', 'endurance'],
    ['existing', 'existingUnit', ['TB','PB'], 'TB', 'endurance']
  ];
  units.forEach(([inputName, selectName, options, defaultValue, kind]) => {
    const input = form.elements.namedItem(inputName); if (!(input instanceof HTMLInputElement)) return;
    const field = input.closest('.field'); if (!field) return;
    let select = form.elements.namedItem(selectName);
    if (!(select instanceof HTMLSelectElement)) { select = createUnitSelect(selectName, options, defaultValue, `${inputName} unit`); }
    select.classList.add('ssd-unit-select'); select.value = select.value || defaultValue; select.dataset.previousUnit = select.value;
    let group = input.closest('.ssd-unit-group');
    if (!group) {
      group = document.createElement('div'); group.className = 'ssd-unit-group'; group.dataset.unitKind = kind;
      const inputHost = input.closest('.input-wrap') || input; if (inputHost.classList?.contains('input-wrap')) inputHost.querySelector('span')?.remove();
      inputHost.before(group); group.append(inputHost, select);
    }
    if (select.dataset.unitReady) return;
    select.dataset.unitReady = 'true';
    select.addEventListener('change', () => {
      const oldUnit = select.dataset.previousUnit || defaultValue, nextUnit = select.value, value = num(input.value);
      if (provided(input.value) && finite(value)) input.value = String(value * unitFactor(oldUnit, kind) / unitFactor(nextUnit, kind));
      select.dataset.previousUnit = nextUnit;
    });
  });
  const suffixes = { warranty: 'years', writes: 'GB/day', horizon: 'years', reserve: '%', low: 'WAF', base: 'WAF', high: 'WAF', years: 'years', waf: 'WAF' };
  Object.entries(suffixes).forEach(([name, suffix]) => {
    const input = form.elements.namedItem(name); if (!(input instanceof HTMLInputElement) || input.closest('.ssd-unit-group')) return;
    const field = input.closest('.field'); if (!field) return;
    const group = document.createElement('div'); group.className = 'ssd-unit-group'; const addon = document.createElement('span'); addon.className = 'ssd-unit-addon'; addon.textContent = suffix;
    input.before(group); group.append(input, addon);
  });
  const existing = form.elements.namedItem('existing'); if (existing instanceof HTMLInputElement) { const helper = existing.closest('.field')?.querySelector('.help, .helper'); if (helper) helper.textContent = 'Optional; host writes already recorded by the drive.'; }
  const metric = form.elements.namedItem('metric');
  if (metric instanceof HTMLSelectElement) {
    const sourceUnit = form.querySelector('[data-source-unit]'), sourceHelp = form.querySelector('[data-source-help]');
    const updateSourceMetric = () => { if (sourceUnit) sourceUnit.textContent = metric.value; if (sourceHelp) sourceHelp.textContent = `Enter the published value in ${metric.value}.`; };
    metric.addEventListener('change', updateSourceMetric); updateSourceMetric();
  }
  const mode = form.elements.namedItem('mode');
  if (mode instanceof HTMLSelectElement) {
    const updateMode = () => form.querySelectorAll('[data-mode-field]').forEach((field) => { const active = field.dataset.modeField === mode.value; field.hidden = !active; field.querySelectorAll('input, select').forEach((control) => { control.disabled = !active; }); });
    mode.addEventListener('change', updateMode); updateMode();
  }
}
if (typeof document !== 'undefined') {
document.querySelectorAll('[data-ssd-form]').forEach((form) => {
  const type = form.dataset.ssdForm, target = document.querySelector('[data-ssd-results]');
  enhanceSsdInputs(form);
  let calculated = false;
  const copyStatus = target.querySelector('[data-copy-status]');
  copyStatus?.setAttribute('role', 'status');
  const printContext = target.querySelector('[data-lifespan-print-context]') || document.createElement('section');
  printContext.className = 'result-card'; printContext.dataset.ssdPrintContext = ''; printContext.hidden = true;
  if (!printContext.parentNode) target.prepend(printContext);
  const clearErrors = () => {
    form.querySelectorAll('[data-error]').forEach((el) => { el.textContent = ''; });
    form.querySelectorAll('[aria-invalid="true"]').forEach((el) => el.removeAttribute('aria-invalid'));
    if (copyStatus) copyStatus.textContent = '';
    printContext.hidden = true;
  };
  form.querySelectorAll('[data-error]').forEach((el) => {
    el.id = `ssd-error-${el.dataset.error}`; el.setAttribute('aria-live', 'polite');
    form.elements.namedItem(el.dataset.error)?.setAttribute('aria-describedby', el.id);
  });
  const calculate = () => {
    const input = Object.fromEntries(new FormData(form));
    const fn = ({ lifespan: calculateLifespan, converter: calculateConverter, cache: calculateCache, vm: calculateVm, remaining: calculateRemaining, health: calculateHealth, overprovisioning: calculateOverprovisioning })[type];
    const output = fn(input); clearErrors();
    if (output.errors) {
      Object.entries(output.errors).forEach(([key, msg]) => {
        const el = form.querySelector(`[data-error="${key}"]`), control = form.elements.namedItem(key);
        if (el) el.textContent = msg;
        if (control instanceof HTMLElement) control.setAttribute('aria-invalid', 'true');
      });
      target.hidden = true; return;
    }
    render(target, output.result, type);
  };
  form.addEventListener('submit', (event) => { event.preventDefault(); calculated = true; calculate(); });
  for (const event of ['input', 'change']) form.addEventListener(event, () => { if (calculated) calculate(); });
  form.querySelector('[data-reset-tool]')?.addEventListener('click', () => {
    calculated = false; form.reset();
    form.querySelectorAll('select[data-previous-unit]').forEach((select) => { select.dataset.previousUnit = select.value; });
    form.querySelector('[name="metric"]')?.dispatchEvent(new Event('change'));
    form.querySelector('[name="mode"]')?.dispatchEvent(new Event('change'));
    target.hidden = true; clearErrors();
  });
  const inputSummary = () => Array.from(form.querySelectorAll('.field')).flatMap((field) => {
    const control = field.querySelector('input:not(:disabled), select:not(:disabled)');
    if (!control) return [];
    const label = field.querySelector('label')?.textContent.trim();
    const value = control instanceof HTMLSelectElement ? control.selectedOptions[0]?.textContent.trim() : provided(control.value) ? control.value : control.name === 'existing' ? 'Not provided (0 assumed)' : 'Not provided';
    const unit = control instanceof HTMLInputElement ? field.querySelector('select.ssd-unit-select:not(:disabled)')?.value || field.querySelector('.ssd-unit-addon, .input-wrap > span, [data-source-unit]')?.textContent.trim() || '' : '';
    return [`${label}: ${value}${unit ? ` ${unit}` : ''}`];
  }).join('; ');
  window.addEventListener('beforeprint', () => {
    if (target.hidden) return;
    printContext.replaceChildren();
    for (const [tag, text] of [['h2', document.querySelector('h1').textContent], ['p', inputSummary()], ['p', location.href]]) {
      const node = document.createElement(tag); node.textContent = text; printContext.append(node);
    }
    printContext.hidden = false;
  });
  window.addEventListener('afterprint', () => { printContext.hidden = true; });
  target.querySelector('[data-copy-results]')?.addEventListener('click', async () => {
    if (target.hidden) return;
    const output = Array.from(target.querySelectorAll('.result-card:not([data-ssd-print-context])')).map((node) => node.innerText).join('\n');
    try { await navigator.clipboard.writeText(`${document.title}\nInputs: ${inputSummary()}\n${output}\n${location.href}`); if (copyStatus) copyStatus.textContent = 'Results copied.'; }
    catch { if (copyStatus) copyStatus.textContent = 'Copy was unavailable; select the results to copy.'; }
  });
  target.querySelector('[data-print-results]')?.addEventListener('click', () => { if (!target.hidden) print(); });
});
}
