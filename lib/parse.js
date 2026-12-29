const MAX_INT = 2147483647;

/**
 * Ids reach us as numbers or strings. Anything invalid becomes 0,
 * which never matches a row because ids start at 1.
 */
function toId(value) {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 && id <= MAX_INT ? id : 0;
}

/** The website sends UTC times as "YYYY-MM-DD HH:mm:ss", without a time zone. */
function utcDate(value) {
  const isPlain = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(value);
  return new Date(isPlain ? `${value.replace(" ", "T")}Z` : value);
}

module.exports = { toId, utcDate };
