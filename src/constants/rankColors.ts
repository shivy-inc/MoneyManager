/** Rank-ordered slice colours (largest first): warm red → yellow → green → teal. */
export const RANK_COLORS = [
  '#EC7A6A',
  '#F09C5C',
  '#F3CF5C',
  '#F8E54A',
  '#C9E25A',
  '#8CD66E',
  '#7ADCCB',
  '#6BC4E8',
  '#8FA6F0',
  '#B895EC',
];
/** Income uses blues only (income is blue everywhere). */
export const INCOME_RANK_COLORS = [
  '#3A72D4',
  '#5C8CE8',
  '#7FA6F0',
  '#9DBDF5',
  '#BBD1F8',
  '#6A8FD8',
  '#4A7FE0',
  '#8DB0F2',
];
export const rankColor = (i: number, income: boolean): string => {
  const list = income ? INCOME_RANK_COLORS : RANK_COLORS;
  return list[i % list.length];
};
