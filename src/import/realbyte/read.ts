import type {SourceData, SourceDb} from './types';

/** SELECTs from plan.md §1.2. Live rows only (ZISDEL = 0). */
export function readSource(db: SourceDb): SourceData {
  return {
    currencies: db.all(
      'select ZISO, ZSYMBOL, ZISMAINCURRENCY from ZCURRENCY where ZISDEL = 0',
    ),
    assetGroups: db.all(
      'select ZUID, ZASSETGROUPNAME from ZASSETGROUP where ZISDEL = 0',
    ),
    assets: db.all(
      `select ZUID, ZNICNAME, ZGROUPUID, ZLEFTMONEY, ZORDER
         from ZASSET where ZISDEL = 0 order by ZORDER, Z_PK`,
    ),
    categories: db.all(
      `select ZUID, ZNAME, ZDOTYPE, ZSTATUS, ZPUID, ZORDER
         from ZCATEGORY where ZISDEL = 0 order by ZDOTYPE, ZORDER, Z_PK`,
    ),
    transactions: db.all(
      `select ZUID, ZDATE, ZTXDATESTR, ZDO_TYPE, ZAMOUNT, ZCONTENT, ZMEMO,
              ZCATEGORYUID, ZASSETUID, ZTOASSETUID, ZTXUIDTRANS
         from ZINOUTCOME where ZISDEL = 0 order by ZDATE, Z_PK`,
    ),
    repeats: db.all(
      `select ZUID, ZDOTYPE, ZREPEATTYPE, ZNEXTDATE, ZENDDATE, ZAMOUNTSUB,
              ZASSETUID, ZTOASSETUID, ZCATEGORYUID, ZPAYEE, ZMEMO
         from ZREPEATTRANSACTION where ZISDEL = 0 order by Z_PK`,
    ),
    budgets: db.all(
      'select ZUID, ZTARGETUID from ZBUDGET where ZISDEL = 0 order by Z_PK',
    ),
    budgetAmounts: db.all(
      'select ZBUDGETUID, ZAMOUNT from ZBUDGETAMOUNT where ZISDEL = 0',
    ),
    etc: db.all(
      `select ZDATAYTYPEKEY, ZDATA from ZETC
          where ZISDEL = 0 and ZDATAYTYPEKEY is not null and ZDATAYTYPEKEY != ''`,
    ),
  };
}
