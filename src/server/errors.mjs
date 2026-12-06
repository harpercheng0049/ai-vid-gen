export class AppError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function publicError(error) {
  if (error instanceof AppError) return { status: error.status, error: error.message };
  if (error?.name === "ZodError") return { status: 400, error: "Invalid request." };
  return { status: 500, error: "The request failed. Please try again later." };
}
