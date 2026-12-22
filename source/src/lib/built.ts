/** Build date. Set SOURCE_DATE_EPOCH for byte-identical rebuilds. */
const when = process.env.SOURCE_DATE_EPOCH ? new Date(Number(process.env.SOURCE_DATE_EPOCH) * 1000) : new Date();
export const BUILT = {
  iso: when.toISOString().slice(0, 10),
  text: when.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }),
};
