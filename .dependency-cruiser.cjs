/** @type {import("dependency-cruiser").IConfiguration} */
module.exports = {
  forbidden: [
    {
      name: "no-server-code-in-web",
      severity: "error",
      from: { path: "^packages/web/src/" },
      to: {
        reachable: true,
        path: [
          "^packages/server/src/",
          "^packages/domain/src/.*[.](live|process)[.]ts$",
          "node_modules/@alchemy[.]run/ai/",
        ],
        pathNot: "node_modules/@alchemy[.]run/ai/(lib/Session(Client)?[.]js|src/Session(Client)?[.]ts)$",
      },
    },
  ],
  options: {
    doNotFollow: { path: "node_modules" },
    enhancedResolveOptions: {
      exportsFields: ["exports"],
      conditionNames: ["import", "default"],
    },
  },
};
