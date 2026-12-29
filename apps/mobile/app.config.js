// app.json is the real app. APP_VARIANT=development makes "Kaizen Dev", a separate app
// for local tests, so the real one and its data stay untouched on the phone.
module.exports = ({ config }) =>
  process.env.APP_VARIANT === "development"
    ? {
        ...config,
        name: "Kaizen Dev",
        scheme: "kaizen-dev",
        android: { ...config.android, package: "app.kaizen.dev" },
      }
    : config;
