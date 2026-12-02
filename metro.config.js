const path = require('path');
const {getDefaultConfig, mergeConfig} = require('@react-native/metro-config');

/**
 * Metro configuration
 * https://reactnative.dev/docs/metro
 *
 * `~/x` resolves to `src/x` (mirrors tsconfig paths; no extra dependency).
 * @type {import('@react-native/metro-config').MetroConfig}
 */
const config = {
  resolver: {
    resolveRequest: (context, moduleName, platform) => {
      const next = moduleName.startsWith('~/')
        ? path.join(__dirname, 'src', moduleName.slice(2))
        : moduleName;
      return context.resolveRequest(context, next, platform);
    },
  },
};

module.exports = mergeConfig(getDefaultConfig(__dirname), config);
