/**
 * Simple in-memory rate limiter middleware.
 * Tracks request counts per IP within a sliding window.
 */
class RateLimiter {
  constructor({ windowMs = 60_000, max = 100 } = {}) {
    this.windowMs = windowMs;
    this.max = max;
    /** @type {Map<string, { count: number, resetTime: number }>} */
    this.clients = new Map();

    // Cleanup expired entries every minute
    setInterval(() => this._cleanup(), 60_000).unref();
  }

  _cleanup() {
    const now = Date.now();
    for (const [key, val] of this.clients) {
      if (now > val.resetTime) this.clients.delete(key);
    }
  }

  /**
   * Returns { allowed: boolean, remaining: number, resetTime: number }
   */
  check(ip) {
    const now = Date.now();
    let record = this.clients.get(ip);

    if (!record || now > record.resetTime) {
      record = { count: 0, resetTime: now + this.windowMs };
      this.clients.set(ip, record);
    }

    record.count++;

    return {
      allowed: record.count <= this.max,
      remaining: Math.max(0, this.max - record.count),
      resetTime: record.resetTime,
    };
  }
}

module.exports = { RateLimiter };
