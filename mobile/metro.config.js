// Metro config that reaches up into ../packages to resolve @route-buddy/contracts.
// Expo's default babel transform handles the raw .ts sources in that package,
// so no pre-build step is needed.

const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

const projectRoot = __dirname;
const workspaceRoot = path.resolve(projectRoot, '..');

const config = getDefaultConfig(projectRoot);

// Watch the whole repo so edits in packages/contracts trigger mobile HMR.
config.watchFolders = [workspaceRoot];

// Resolve dependencies from both the mobile project and the workspace root.
config.resolver.nodeModulesPaths = [
  path.resolve(projectRoot, 'node_modules'),
  path.resolve(workspaceRoot, 'node_modules'),
];

// Hard pin the contracts package to its source so TS resolution + Metro
// resolution agree on the same entrypoint.
config.resolver.extraNodeModules = {
  '@route-buddy/contracts': path.resolve(workspaceRoot, 'packages/contracts'),
};

module.exports = config;
