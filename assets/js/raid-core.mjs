import { tbToTib, formatTb, formatTib } from './storage-units.mjs';

export const RAID_LAYOUTS = {
  mirror: { label: 'RAID 1 / 10 (mirrored pairs)', minimum: 2, evenOnly: true, overhead: (count) => count / 2, tolerance: 1, note: 'Two drives form RAID 1; four or more form striped mirrored pairs (RAID 10). One failure is always survivable; a second is survivable only in a different pair.' },
  single: { label: 'RAID 5 (single parity)', minimum: 3, overhead: () => 1, tolerance: 1, note: 'Generic same-size single-parity model.' },
  dual: { label: 'RAID 6 (dual parity)', minimum: 4, overhead: () => 2, tolerance: 2, note: 'Generic same-size dual-parity model.' }
};

export function calculateRaid(layout, drives, driveTb) {
  const meta = RAID_LAYOUTS[layout];
  if (!meta || !Number.isInteger(drives) || drives < meta.minimum || !Number.isFinite(driveTb) || driveTb <= 0 || (meta.evenOnly && drives % 2)) return null;
  const protectionDrives = meta.overhead(drives);
  const usableTb = (drives - protectionDrives) * driveTb;
  return { ...meta, drives, driveTb, protectionDrives, rawTb: drives * driveTb, usableTb, overheadTb: protectionDrives * driveTb, usableTib: tbToTib(usableTb), summary: `${formatTb(usableTb)} usable (${formatTib(tbToTib(usableTb))}) from ${formatTb(drives * driveTb)} raw` };
}

export function layoutsFor(requiredTb, protection, candidates, ceilingTb) {
  return candidates.map((drives) => {
    const layout = protection === 'dual' ? 'dual' : protection === 'mirror' ? 'mirror' : 'single';
    const meta = RAID_LAYOUTS[layout];
    if (drives < meta.minimum) return { drives, rejected: `${meta.label} needs at least ${meta.minimum} drives.` };
    const dataDrives = drives - meta.overhead(drives);
    const minimumDriveTb = Math.ceil(requiredTb / dataDrives - 1e-9);
    if (minimumDriveTb > ceilingTb) return { drives, rejected: `Needs ${minimumDriveTb} TB drives, above your ${ceilingTb} TB ceiling.` };
    return { drives, layout, dataDrives, minimumDriveTb, usableTb: dataDrives * minimumDriveTb, spareBays: 0, text: `${drives} bays × ${minimumDriveTb} TB: ${formatTb(dataDrives * minimumDriveTb)} usable` };
  });
}
