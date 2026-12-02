import type {SourceData, SourceDb} from './types';

/** SELECTs for the Realbyte Core Data tables. Live rows only (ZISDEL = 0 or NULL; newer backups leave it NULL on some rows). */
export function readSource(db: SourceDb): SourceData {
  return {
    currencies: db.all(
      'select ZISO, ZSYMBOL, ZISMAINCURRENCY from ZCURRENCY where coalesce(ZISDEL, 0) = 0',
    ),
    assetGroups: db.all(
      'select ZUID, ZASSETGROUPNAME from ZASSETGROUP where coalesce(ZISDEL, 0) = 0',
    ),
    assets: db.all(
      `select ZUID, ZNICNAME, ZGROUPUID, ZLEFTMONEY, ZORDER
         from ZASSET where coalesce(ZISDEL, 0) = 0 order by ZORDER, Z_PK`,
    ),
    categories: db.all(
      `select ZUID, ZNAME, ZDOTYPE, ZSTATUS, ZPUID, ZORDER
         from ZCATEGORY where coalesce(ZISDEL, 0) = 0 order by ZDOTYPE, ZORDER, Z_PK`,
    ),
    transactions: db.all(
      `select ZUID, ZDATE, ZTXDATESTR, ZDO_TYPE, ZAMOUNT, ZCONTENT, ZMEMO,
              ZCATEGORYUID, ZASSETUID, ZTOASSETUID, ZTXUIDTRANS
         from ZINOUTCOME where coalesce(ZISDEL, 0) = 0 order by ZDATE, Z_PK`,
    ),
    repeats: db.all(
      `select ZUID, ZDOTYPE, ZREPEATTYPE, ZNEXTDATE, ZENDDATE, ZAMOUNTSUB,
              ZASSETUID, ZTOASSETUID, ZCATEGORYUID, ZPAYEE, ZMEMO
         from ZREPEATTRANSACTION where coalesce(ZISDEL, 0) = 0 order by Z_PK`,
    ),
    budgets: db.all(
      'select ZUID, ZTARGETUID from ZBUDGET where coalesce(ZISDEL, 0) = 0 order by Z_PK',
    ),
    budgetAmounts: db.all(
      'select ZBUDGETUID, ZAMOUNT from ZBUDGETAMOUNT where coalesce(ZISDEL, 0) = 0',
    ),
    etc: db.all(
      `select ZDATAYTYPEKEY, ZDATA from ZETC
          where coalesce(ZISDEL, 0) = 0 and ZDATAYTYPEKEY is not null and ZDATAYTYPEKEY != ''`,
    ),
  };
}
