/** A table as scraped from a page: every row has one cell per header. */
export interface Table {
  /** 1-based position among the page's data tables; used in the output file name. */
  position: number;
  caption?: string;
  /** Nearest section heading above the table (e.g. "Outdoor"); the title when there is no caption. */
  section?: string;
  headers: string[];
  rows: string[][];
}

export interface Column {
  header: string;
  /** Cleaned cell text. */
  values: string[];
  /** Parsed number per cell, null where the cell is not numeric. */
  numericValues: (number | null)[];
  isNumeric: boolean;
}

/** What gets plotted. X values are implicit: 1..values.length. */
export interface Series {
  label: string;
  unit?: string;
  title: string;
  values: number[];
  skipped: number;
}

/** One plotted table. */
export interface TableResult {
  position: number;
  title: string;
  column: string;
  unit?: string;
  plotted: number;
  skipped: number;
  total: number;
  file: string;
}

/** A data table that was left out, and why. */
export interface SkippedTable {
  position: number;
  title: string;
  reason: string;
}

export interface RunResult {
  plotted: TableResult[];
  skipped: SkippedTable[];
}
