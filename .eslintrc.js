
module.exports = {
  root: true,
  env: {
    es6: true,
    node: true,
  },
  extends: [
    "eslint:recommended",
    "plugin:import/errors",
    "plugin:import/warnings",
    "plugin:import/typescript",
    "google",
    "plugin:@typescript-eslint/recommended",
  ],
  parser: "@typescript-eslint/parser",
  parserOptions: {
    project: ["tsconfig.json"],
    sourceType: "module",
  },
  ignorePatterns: [
    "/lib/**/*", // Ignore built files.
    "/generated/**/*", // Ignore generated files.
    "src/functions/lib/**/*", // Ignore compiled functions code
    "functions/**/*", // Ignore the entire functions directory at the root
    "src/functions/**/*" // Ignore the functions directory inside src
  ],
  plugins: [
    "@typescript-eslint",
    "import",
  ],
  rules: {
    "quotes": ["warn", "double"],
    "import/no-unresolved": 0,
    "indent": "off",
    "require-jsdoc": "off",
    "valid-jsdoc": "off",
    "max-len": "off",
    "@typescript-eslint/no-unused-vars": "warn",
    "@typescript-eslint/no-explicit-any": "warn",
    "comma-dangle": "off",
    "new-cap": "off",
    "camelcase": "off",
    "@typescript-eslint/no-empty-interface": "warn",
    "object-curly-spacing": "off",
    "eol-last": "off",
    "no-trailing-spaces": "off",
    "padded-blocks": "off",
  },
};
