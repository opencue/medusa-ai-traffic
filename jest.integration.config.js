const base = require("./jest.config.js")

/** Module integration tests: need a Postgres (DB_HOST, DB_PORT, DB_USERNAME, DB_PASSWORD; see README). */
module.exports = { ...base, testMatch: ["**/integration-tests/**/*.spec.[jt]s"], modulePathIgnorePatterns: ["dist/", "<rootDir>/.medusa/"] }
