/**
 * Lightweight request logger.
 * Logs method, URL, status code, and response time.
 */
function logRequest(req, statusCode, startTime) {
  const duration = Date.now() - startTime;
  const timestamp = new Date().toISOString();
  const method = req.method.padEnd(6);
  const url = req.url;
  const status = statusCode;

  // Color-code status
  let color = "\x1b[32m"; // green
  if (status >= 400) color = "\x1b[33m"; // yellow
  if (status >= 500) color = "\x1b[31m"; // red
  const reset = "\x1b[0m";

  console.log(
    `${timestamp}  ${method} ${url}  ${color}${status}${reset}  ${duration}ms`
  );
}

module.exports = { logRequest };
