/**
 * Generates a stable unique ID with an entity prefix.
 */
export function generateId(prefix = 'id') {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}

/**
 * Derives a 3-letter uppercase prefix from a costume model name.
 * E.g. "Blancanieves" -> "BLA", "Reina Colonial" -> "RCO"
 */
export function deriveCodePrefix(name) {
  const clean = (name || 'VST')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9\s]/g, '')
    .trim()
    .toUpperCase();

  const words = clean.split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    return (words[0].slice(0, 2) + words[1].slice(0, 1)).padEnd(3, 'X').slice(0, 3);
  }
  return (clean.replace(/\s+/g, '') || 'VST').slice(0, 3).padEnd(3, 'X');
}

/**
 * Generates the next unique human-readable code for a physical unit, e.g., BLN-001, BLN-002.
 */
export function generateNextUnitCode(prefix, existingUnits = []) {
  const normalizedPrefix = (prefix || 'VST').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4) || 'VST';
  const existingCodes = new Set(existingUnits.map((u) => (u.code || '').toUpperCase()));

  let maxNum = 0;
  const regex = new RegExp(`^${normalizedPrefix}-(\\d+)$`);
  for (const unit of existingUnits) {
    const match = regex.exec((unit.code || '').toUpperCase());
    if (match) {
      const n = Number(match[1]);
      if (n > maxNum) maxNum = n;
    }
  }

  let candidateNum = maxNum + 1;
  while (true) {
    const code = `${normalizedPrefix}-${String(candidateNum).padStart(3, '0')}`;
    if (!existingCodes.has(code)) {
      return code;
    }
    candidateNum += 1;
  }
}

/**
 * Generates sequential document codes for reservations (RES-0001) and rentals (ALQ-0001).
 */
export function generateDocCode(prefix, existingDocs = []) {
  let maxNum = 0;
  const regex = new RegExp(`^${prefix}-(\\d+)$`);
  for (const doc of existingDocs) {
    const match = regex.exec((doc.code || '').toUpperCase());
    if (match) {
      const n = Number(match[1]);
      if (n > maxNum) maxNum = n;
    }
  }
  return `${prefix}-${String(maxNum + 1).padStart(4, '0')}`;
}
