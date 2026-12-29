const { colors, fonts } = require("./theme");

/** @type {import("tailwindcss").Config} */
module.exports = {
  content: ["./src/**/*.{ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors,
      fontFamily: Object.fromEntries(Object.entries(fonts).map(([name, family]) => [name, [family]])),
    },
  },
};
