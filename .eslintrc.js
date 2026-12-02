module.exports = {
  root: true,
  extends: '@react-native',
  rules: {
    // Theme-driven styles are computed from tokens, so inline style objects are the norm here.
    'react-native/no-inline-styles': 'off',
  },
};
