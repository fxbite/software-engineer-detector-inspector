/**
 * The whole cell must be a number plus an optional metric unit and an
 * optional parenthesised remark and trailing note symbols (the real page marks some records with "*"). Anchoring matters: a looser "starts with a
 * digit" rule would read the date "13 February 1926" as 13, and "4 ft 10 in"
 * (imperial only) is deliberately not accepted because we never convert units.
 */
const MEASUREMENT = /^(-?\d+(?:\.\d+)?)\s*(m|cm|km|kg|s|%)?\s*(?:\(.*\))?\s*[*†‡]*$/i;

export interface Measurement {
  value: number;
  unit?: string;
}

export function parseMeasurement(cell: string): Measurement | null {
  const m = MEASUREMENT.exec(cell.trim());
  if (!m) return null;
  return { value: Number(m[1]), unit: m[2]?.toLowerCase() };
}

export function parseNumber(cell: string): number | null {
  return parseMeasurement(cell)?.value ?? null;
}
