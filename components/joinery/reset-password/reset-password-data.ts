import type { PasswordRule } from "@/components/joinery/password-input/password-input";
import { defaultPasswordRules } from "@/components/joinery/password-input/password-input";

export type ResetPasswordStep = "form" | "success" | "expired";

export type ResetPasswordValues = { password: string; confirm: string; signOutOthers: boolean };

/** Every text of the Reset password block, so a product swaps copy without touching JSX */
export type ResetPasswordData = {
  product: string;
  email: string;
  /** The rules the new password must meet, checked as the user types */
  rules: PasswordRule[];
  form: {
    title: string;
    /** {email} is replaced */
    description: string;
    passwordLabel: string;
    confirmLabel: string;
    mismatch: string;
    signOutLabel: string;
    /** {count} is replaced */
    signOutHint: string;
    otherSessions: number;
    submitLabel: string;
    backLabel: string;
  };
  success: {
    title: string;
    /** {email} and {count} are replaced */
    description: string;
    descriptionKept: string;
    submitLabel: string;
    note: string;
  };
  expired: {
    title: string;
    description: string;
    emailLabel: string;
    hint: string;
    submitLabel: string;
    sentLabel: string;
    backLabel: string;
  };
  aside: { title: string; body: string };
};

export const defaultResetPasswordValues: ResetPasswordValues = { password: "", confirm: "", signOutOthers: true };

export const defaultResetPasswordData: ResetPasswordData = {
  product: "Harbor",
  email: "elena@northwind.io",
  rules: defaultPasswordRules,
  form: {
    title: "Choose a new password",
    description: "For {email}. Use one you do not use anywhere else.",
    passwordLabel: "New password",
    confirmLabel: "Confirm password",
    mismatch: "The two passwords do not match yet.",
    signOutLabel: "Sign out of other devices",
    signOutHint: "Ends {count} other sessions, the MacBook and the iPhone signed in last week.",
    otherSessions: 2,
    submitLabel: "Update password",
    backLabel: "Back to sign in",
  },
  success: {
    title: "Password updated",
    description: "You can now sign in to {email} with your new password. We signed you out of {count} other sessions.",
    descriptionKept: "You can now sign in to {email} with your new password. Your other sessions stay signed in.",
    submitLabel: "Continue to Northwind",
    note: "We also emailed you a confirmation. Not you? Reply to it and we will lock the account.",
  },
  expired: {
    title: "This reset link has expired",
    description: "Reset links work once and last 30 minutes. The one sent at 9:42 is no longer valid.",
    emailLabel: "Work email",
    hint: "We will send a fresh link to the same address.",
    submitLabel: "Send a new link",
    sentLabel: "New link sent",
    backLabel: "Back to sign in",
  },
  aside: {
    title: "One password for the whole workspace",
    body: "Northwind, its 64 members and every agent you approve stay as they are. The new password works on every device from now on.",
  },
};
