export type ForgotPasswordStep = "form" | "sent";

/** Every text of the Forgot password block, so a product swaps copy without touching JSX */
export type ForgotPasswordData = {
  product: string;
  email: string;
  form: {
    title: string;
    description: string;
    emailLabel: string;
    emailHint: string;
    submitLabel: string;
    backLabel: string;
    /** Under the form: SSO accounts have no password here */
    ssoNote: string;
  };
  sent: {
    title: string;
    /** {email} is replaced */
    description: string;
    mailApps: { id: string; label: string; href: string }[];
    /** Muted tips in the grey box */
    tips: string[];
    resendSeconds: number;
    resendLabel: string;
    differentEmailLabel: string;
    backLabel: string;
  };
  aside: { title: string; body: string };
};

export const defaultForgotPasswordData: ForgotPasswordData = {
  product: "Harbor",
  email: "elena@northwind.io",
  form: {
    title: "Reset your password",
    description: "Enter the email you sign in with. We will send you a link to choose a new password.",
    emailLabel: "Work email",
    emailHint: "The link works once and expires in 30 minutes.",
    submitLabel: "Send reset link",
    backLabel: "Back to sign in",
    ssoNote: "Your workspace uses Google or SAML SSO? Sign in with it instead, there is no password to reset.",
  },
  sent: {
    title: "Check your email",
    description: "If an account exists for {email}, a reset link is on its way. It expires in 30 minutes.",
    mailApps: [
      { id: "gmail", label: "Open Gmail", href: "https://mail.google.com" },
      { id: "outlook", label: "Open Outlook", href: "https://outlook.office.com" },
    ],
    tips: ["It comes from no-reply@harbor.app, with the subject Reset your Harbor password.", "Nothing after a few minutes? Look in spam or promotions."],
    resendSeconds: 45,
    resendLabel: "Resend link",
    differentEmailLabel: "Use a different email",
    backLabel: "Back to sign in",
  },
  aside: {
    title: "Back to work in a minute",
    body: "Northwind, your teammates and their roles are exactly where you left them. Only the password changes.",
  },
};
