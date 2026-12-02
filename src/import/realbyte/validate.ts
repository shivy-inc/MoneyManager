import type {
  ImportIssue,
  ImportSummary,
  MappedBundle,
  SourceData,
} from './types';

/** Checks references and builds the preview summary (counts + problems). */
export function validate(
  bundle: MappedBundle,
  _src: SourceData,
  mapIssues: ImportIssue[] = [],
): ImportSummary {
  const issues = [...mapIssues];
  const err = (code: string, message: string) =>
    issues.push({level: 'error', code, message});

  const accountUids = new Set(bundle.accounts.map(a => a.ref));
  const categoryUids = new Set(bundle.categories.map(c => c.ref));
  const seen = new Set<string>();

  for (const t of bundle.transactions) {
    if (t.sourceUid !== null) {
      if (seen.has(t.sourceUid)) {
        err('tx-duplicate-uid', `Duplicate transaction uid ${t.sourceUid}`);
      }
      seen.add(t.sourceUid);
    }
    if (!accountUids.has(t.accountUid)) {
      err(
        'tx-account',
        `Transaction ${t.sourceUid}: unknown account "${t.accountUid}"`,
      );
    }
    if (t.type === 'transfer') {
      if (!t.toAccountUid || !accountUids.has(t.toAccountUid)) {
        err(
          'tx-to-account',
          `Transfer ${t.sourceUid}: unknown destination account`,
        );
      }
    } else if (!t.categoryUid || !categoryUids.has(t.categoryUid)) {
      err(
        'tx-category',
        `Transaction ${t.sourceUid}: unknown category "${t.categoryUid}"`,
      );
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(t.day)) {
      err('tx-day', `Transaction ${t.sourceUid}: bad day "${t.day}"`);
    } else if (t.occurredAt.slice(0, 10) !== t.day) {
      issues.push({
        level: 'warning',
        code: 'tx-day-mismatch',
        message: `Transaction ${t.sourceUid}: ZTXDATESTR ${
          t.day
        } differs from ZDATE day ${t.occurredAt.slice(0, 10)}`,
      });
    }
    if (!Number.isInteger(t.amountMinor) || t.amountMinor < 0) {
      err(
        'tx-amount',
        `Transaction ${t.sourceUid}: invalid amount ${t.amountMinor}`,
      );
    } else if (t.amountMinor === 0) {
      issues.push({
        level: 'warning',
        code: 'tx-zero-amount',
        message: `Transaction ${t.sourceUid} (${t.day}): amount is 0; imported as-is`,
      });
    }
  }
  for (const r of bundle.recurrences) {
    if (!accountUids.has(r.accountUid)) {
      err('rec-account', `Recurrence ${r.sourceUid}: unknown account`);
    }
    if (
      r.type !== 'transfer' &&
      (!r.categoryUid || !categoryUids.has(r.categoryUid))
    ) {
      err('rec-category', `Recurrence ${r.sourceUid}: unknown category`);
    }
  }

  const days = bundle.transactions.map(t => t.day).sort();
  const count = (type: string) =>
    bundle.transactions.filter(t => t.type === type).length;
  return {
    accounts: bundle.accounts.length,
    topLevelCategories: bundle.categories.filter(c => !c.parentUid).length,
    subCategories: bundle.categories.filter(c => c.parentUid).length,
    income: count('income'),
    expense: count('expense'),
    transfers: count('transfer'),
    recurrences: bundle.recurrences.length,
    caps: bundle.categories.filter(c => c.monthlyCapMinor !== null).length,
    firstDay: days[0] ?? null,
    lastDay: days[days.length - 1] ?? null,
    issues,
  };
}

export function hasErrors(summary: ImportSummary): boolean {
  return summary.issues.some(i => i.level === 'error');
}
