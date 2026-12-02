import {useMemo, useState} from 'react';
import {
  CatLite,
  TrendBucket,
  TrendMode,
  inRange,
  todayLocal,
  trendSeries,
} from '~/domain';
import {useData} from '~/stores/data';

/** Trend state shared by the category and subcategory screens. */
export function useTrend(
  categoryId: number,
  exact: boolean,
  initialDay: string,
  initialMode: TrendMode,
) {
  const {transactions, categories, appSettings} = useData();
  const [mode, setMode] = useState<TrendMode>(initialMode);
  const [day, setDay] = useState(initialDay); // a day inside the selected bucket
  const n = mode === 'year' ? 6 : 12;
  const buckets: TrendBucket[] = useMemo(
    () =>
      trendSeries(
        transactions,
        categories as CatLite[],
        categoryId,
        exact,
        mode,
        todayLocal(),
        n,
        appSettings.weekStartDay,
        appSettings.monthStartDay,
      ),
    [transactions, categories, categoryId, exact, mode, n, appSettings],
  );
  const selected =
    buckets.find(b => inRange(day, b.range)) ?? buckets[buckets.length - 1];
  return {
    mode,
    setMode,
    buckets,
    selected,
    select: (key: string) => {
      const b = buckets.find(x => x.month === key);
      if (b) {
        setDay(b.range.start);
      }
    },
  };
}
