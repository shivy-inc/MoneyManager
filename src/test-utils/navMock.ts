/** Route params the mocked useRoute() returns; set with setParams(). */
let params: Record<string, unknown> = {};
export const setParams = (p: Record<string, unknown>) => {
  params = p;
};

/** Stand-in for @react-navigation/native in screen tests (see test-utils/screens). */
export const navMock = {
  ...jest.requireActual('@react-navigation/native'),
  useNavigation: () => ({
    navigate: jest.fn(),
    goBack: jest.fn(),
    setOptions: jest.fn(),
    replace: jest.fn(),
  }),
  useRoute: () => ({params}),
};
