export class CheckError extends Error {
  constructor(code, message, options) {
    super(message, options);
    this.name = "CheckError";
    this.code = code;
  }
}
