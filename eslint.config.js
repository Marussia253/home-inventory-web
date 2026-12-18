import js from "@eslint/js";
export default [
  { ignores: ["dist/**"] },
  js.configs.recommended,
  {
    languageOptions: {
      globals: Object.fromEntries(
        [
          "document",
          "localStorage",
          "fetch",
          "Response",
          "AbortSignal",
          "URL",
          "Option",
          "FormData",
          "confirm",
        ].map((key) => [key, "readonly"]),
      ),
    },
    rules: { eqeqeq: "error", "no-var": "error", "prefer-const": "error" },
  },
];
