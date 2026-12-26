/** The app's texts in English, by page. `as const` lets TypeScript check every name and {{value}}. */
export const en = {
  counter: {
    title: "Counter: {{id}}",
    stopped: "Live updates stopped. Reload to reconnect.",
    connecting: "Connecting…",
    reconnecting: "Reconnecting…",
    live: "Live: changes show up for everyone right away.",
    count: "Count",
    take: "Take one",
    add: "Add one",
    gallery: "See the UI components",
    retry: "Try again",
    problems: {
      Rejected: "The counter is already at zero.",
      Denied: "You're logged out. Reload to log in again.",
      Unknown: "Couldn't confirm that change.",
      Reused: "That change was refused.",
    },
  },
} as const;
