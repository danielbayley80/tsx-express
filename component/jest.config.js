module.exports = {
      preset: 'ts-jest',
      testEnvironment: 'node',
      forceExit: true,
      testMatch: ['**/*.test.ts'],
      moduleNameMapper: {
            '^react$': 'preact/compat',
            '^react/(.*)$': 'preact/compat/$1',
            '^react-dom$': 'preact/compat',
            '^react-dom/(.*)$': 'preact/compat/$1',
      },
      transform: {
            '^.+\\.tsx?$': 'ts-jest',
            // Preact 11 publishes ESM. Jest needs it turned into CommonJS.
            '^.+\\.mjs$': '<rootDir>/jest-preact-transform.js',
      },
      transformIgnorePatterns: [
            'node_modules/(?!(preact|preact-render-to-string)/)',
      ],
      maxWorkers: 4,
      moduleFileExtensions: ['ts', 'tsx', 'js', 'jsx', 'mjs', 'json', 'node'],
};