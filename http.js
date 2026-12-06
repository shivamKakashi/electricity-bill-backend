// An error whose message is safe to show the user.
class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

// Wraps an async handler: its return value is sent as JSON, and errors become
// { message } responses (unexpected ones are logged and kept vague).
const asyncRoute = (handler) => async (req, res) => {
  try {
    res.json(await handler(req, res));
  } catch (error) {
    if (error instanceof HttpError) {
      return res.status(error.status).json({ message: error.message });
    }
    console.error(error);
    res.status(500).json({ message: "Something went wrong. Please try again." });
  }
};

module.exports = { HttpError, asyncRoute };
