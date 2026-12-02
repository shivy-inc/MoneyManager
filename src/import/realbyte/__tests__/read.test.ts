/**
 * @jest-environment node
 */
import Database from 'better-sqlite3';
import {readSource} from '../read';

const TABLES = {
  ZCURRENCY: 'ZISO, ZSYMBOL, ZISMAINCURRENCY',
  ZASSETGROUP: 'ZUID, ZASSETGROUPNAME',
  ZASSET: 'ZUID, ZNICNAME, ZGROUPUID, ZLEFTMONEY, ZORDER',
  ZCATEGORY: 'ZUID, ZNAME, ZDOTYPE, ZSTATUS, ZPUID, ZORDER',
  ZINOUTCOME:
    'ZUID, ZDATE, ZTXDATESTR, ZDO_TYPE, ZAMOUNT, ZCONTENT, ZMEMO, ZCATEGORYUID, ZASSETUID, ZTOASSETUID, ZTXUIDTRANS',
  ZREPEATTRANSACTION:
    'ZUID, ZDOTYPE, ZREPEATTYPE, ZNEXTDATE, ZENDDATE, ZAMOUNTSUB, ZASSETUID, ZTOASSETUID, ZCATEGORYUID, ZPAYEE, ZMEMO',
  ZBUDGET: 'ZUID, ZTARGETUID',
  ZBUDGETAMOUNT: 'ZBUDGETUID, ZAMOUNT',
  ZETC: 'ZDATAYTYPEKEY, ZDATA',
};

describe('readSource', () => {
  it('treats a NULL ZISDEL as live and 1 as deleted', () => {
    const raw = new Database(':memory:');
    for (const [t, cols] of Object.entries(TABLES)) {
      raw.exec(
        `create table ${t} (Z_PK integer primary key, ZISDEL integer, ${cols})`,
      );
    }
    raw.exec(`insert into ZCURRENCY (ZISDEL, ZISO, ZSYMBOL, ZISMAINCURRENCY) values
      (null, 'INR', '₹', 1), (0, 'JPY', '¥', 0), (1, 'USD', '$', 0)`);
    raw.exec(`insert into ZETC (ZISDEL, ZDATAYTYPEKEY, ZDATA) values
      (null, 'a', '1'), (1, 'b', '2')`);
    const db = {all: (sql: string) => raw.prepare(sql).all() as never[]};
    const src = readSource(db as never);
    expect(src.currencies.map(c => c.ZISO)).toEqual(['INR', 'JPY']);
    expect(src.etc.map(e => e.ZDATAYTYPEKEY)).toEqual(['a']);
  });
});
