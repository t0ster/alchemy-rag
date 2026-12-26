/** The app's texts in English, by page. `as const` lets TypeScript check every name and {{value}}. */
export const en = {
  logIn: {
    title: "Log in",
    heading: "Log in or sign up",
    welcome: "Welcome to {{company}}",
    google: "Continue with Google",
    or: "or",
    email: "Email",
    submit: "Continue with email",
    // One sentence around two links, in pieces, in order.
    agree: "By continuing, you agree to our ",
    terms: "Terms of Service",
    and: " and ",
    privacy: "Privacy Policy",
  },
  logInCode: {
    title: "Check your email",
    sentTo: "We sent a {{length}}-digit code to ",
    code: "Code from the email",
    // What a screen reader says for each box.
    digit: "Code from the email {{number}} of {{length}}",
    checking: "Checking the code",
    resent: "We sent you a new code.",
    resend: "Send a new code",
    notReceived: "Didn't get it? Send a new code",
    back: "Use another email",
  },
  logInName: {
    title: "What's your name?",
    account: "You're creating an account for ",
    name: "Full name",
    submit: "Create account",
  },
  // What went wrong: one text for each reason in session/services/Auth.ts.
  problems: {
    InvalidEmail: "Enter a full email address, such as name@example.com.",
    MissingName: "Enter your name.",
    GoogleFailed: "Google didn't log you in. Try again, or use your email.",
    TooManyTries: "Too many tries. Wait a minute, then try again.",
    CodeNotSent: "We couldn't send the code. Try again.",
    WrongCode: "That code isn't right. Check it and try again.",
    CodeExpired: "This code has expired.",
    TooManyWrongCodes: "Too many wrong codes. This one no longer works.",
    CodeNotChecked: "We couldn't check the code. Try again.",
    NameNotSaved: "We couldn't save your name. Try again.",
    NotLoggedOut: "We couldn't log you out. Try again.",
    ServerUnreachable: "We couldn't reach the server. Reload to try again.",
  },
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
  app: {
    logOut: "Log out",
    // What a screen reader says for the language switch, before the language in use.
    language: "Language",
    // What a screen reader says for a spinner.
    loading: "Loading",
    notFound: "Page not found",
    nothingHere: "There is nothing at this address.",
    toCounter: "Go to the counter",
  },
  // The mail with the login code, which is plain text.
  mail: {
    subject: "Your login code: {{otp}}",
    text: "{{otp}} is your login code. It works for 5 minutes.\n\nDidn't ask for it? Ignore this mail.",
  },
} as const;
