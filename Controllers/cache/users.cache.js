class UserCache {
  constructor() {
    this.cache = null;
    this.lastUpdated = null;
    this.cacheDuration = 5 * 60 * 1000; 
  }

  set(users) {
    this.cache = users;
    this.lastUpdated = new Date();
  }

  get() {
    if (!this.cache || !this.lastUpdated) {
      return null;
    }
    const now = new Date();
    const timeDiff = now - this.lastUpdated;

    if (timeDiff > this.cacheDuration) {
      this.clear();
      return null;
    }

    return this.cache;
  }

  clear() {
    this.cache = null;
    this.lastUpdated = null;
  }

  invalidate() {
    this.clear();
  }

  getInfo() {
    return {
      hasCache: !!this.cache,
      userCount: this.cache ? this.cache.length : 0,
      lastUpdated: this.lastUpdated,
      isExpired: this.lastUpdated
        ? new Date() - this.lastUpdated > this.cacheDuration
        : true,
    };
  }
}

module.exports = new UserCache();
