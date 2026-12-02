/* eslint-env jest */
jest.mock(
  'react-native-safe-area-context',
  () => require('react-native-safe-area-context/jest/mock').default,
);
// Native modules that are not available under Jest.
jest.mock('@op-engineering/op-sqlite', () => ({open: jest.fn()}));
jest.mock('react-native-fs', () => ({}));
jest.mock('react-native-share', () => ({open: jest.fn()}));
jest.mock('@react-native-documents/picker', () => ({
  pick: jest.fn(),
  types: {allFiles: '*/*'},
  isErrorWithCode: () => false,
  errorCodes: {OPERATION_CANCELED: 'OPERATION_CANCELED'},
}));
jest.mock('react-native-vision-camera', () => ({
  Camera: 'Camera',
  isScannedCode: () => false,
  useCameraDevice: () => undefined,
  useCameraPermission: () => ({
    hasPermission: false,
    canRequestPermission: true,
    requestPermission: jest.fn(),
  }),
  useObjectOutput: () => ({}),
}));
