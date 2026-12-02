import type {Account} from '~/db/schema';

/** Account groups (the account "categories"); accounts sit inside these by kind. */
export const ACCOUNT_GROUPS: {
  kinds: Account['kind'][];
  title: string;
  icon: string;
}[] = [
  {kinds: ['cash'], title: 'Cash', icon: 'wallet'},
  {kinds: ['bank', 'savings'], title: 'Bank accounts', icon: 'dollar'},
  {kinds: ['card'], title: 'Credit cards', icon: 'sheet'},
  {kinds: ['other'], title: 'Other', icon: 'grid'},
];
