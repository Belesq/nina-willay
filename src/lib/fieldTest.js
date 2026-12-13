// Number of volunteers in the 13 Dec field test (docs/FIELD_TEST.md). The team sets it; null shows "N".
export const FIELD_N = 4;
export const fieldN = () => (Number.isInteger(FIELD_N) ? FIELD_N : 'N');
