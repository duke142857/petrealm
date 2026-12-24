function newEventId(prefix) {
  const t = Date.now();
  const r = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${t}_${r}`;
}

module.exports = {
  newEventId,
};