/**
 * One error class per failure the user can cause or meet. The CLI maps each to
 * a distinct exit code, so scripts can tell "bad URL" from "network down".
 */
export class PlotterError extends Error {
  constructor(message: string, readonly exitCode: number) {
    super(message);
    this.name = new.target.name;
  }
}
export class InvalidUrlError extends PlotterError {
  constructor(message: string) { super(message, 2); }
}
export class FetchError extends PlotterError {
  constructor(message: string) { super(message, 3); }
}
export class NoTableError extends PlotterError {
  constructor(message = 'no data table found on the page') { super(message, 4); }
}
export class NoNumericColumnError extends PlotterError {
  constructor(message = 'no plottable numeric column found') { super(message, 5); }
}
export class WriteError extends PlotterError {
  constructor(message: string) { super(message, 6); }
}
