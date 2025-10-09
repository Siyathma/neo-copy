// Mock sharp module to prevent build errors
// This is used when sharp is not available (e.g., in AWS Amplify)

module.exports = function sharp() {
  throw new Error('Sharp is not available. Images should be unoptimized.');
};

module.exports.default = module.exports;

