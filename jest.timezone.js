// Runs before the test workers start: a fixed zone with daylight saving makes the alarm-time tests deterministic.
module.exports = async () => {
  process.env.TZ = 'America/New_York';
};
