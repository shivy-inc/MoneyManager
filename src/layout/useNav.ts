import {useNavigation} from '@react-navigation/native';

export interface Nav {
  navigate: (name: string, params?: object) => void;
  goBack: () => void;
  setOptions: (o: object) => void;
}
/** Loosely typed navigation handle so screens can jump across stacks/modals. */
export const useNav = (): Nav => useNavigation() as unknown as Nav;
