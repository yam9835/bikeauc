// jest.config.js
module.exports = {
  testEnvironment: 'node',
  testTimeout: 30000,
  coverageDirectory: 'coverage',
  collectCoverageFrom: ['controllers/**/*.js', 'middleware/**/*.js', 'models/**/*.js'],
};
