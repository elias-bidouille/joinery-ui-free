import type { AuthProvider } from "./auth-layout";

export type SignInStep = "default" | "magic-link-sent" | "otp" | "error" | "sso";

/** Every text of the Sign in block, so a product swaps copy without touching JSX */
export type SignInData = {
  product: string;
  email: string;
  providers: AuthProvider[];
  /** The SAML button under the providers */
  ssoLabel: string;
  form: {
    title: string;
    description: string;
    emailLabel: string;
    emailHint: string;
    submitLabel: string;
    legal: string;
  };
  sent: {
    title: string;
    /** {email} is replaced */
    description: string;
    mailApps: { id: string; label: string; href: string }[];
    codeHint: string;
    codeLabel: string;
    resendSeconds: number;
    differentEmailLabel: string;
  };
  otp: {
    title: string;
    description: string;
    submitLabel: string;
    trustLabel: string;
    resendSeconds: number;
    /** Digits already typed in the Figma state */
    prefill: string;
  };
  expired: {
    title: string;
    description: string;
    hint: string;
    submitLabel: string;
    codeLabel: string;
  };
  sso: {
    title: string;
    description: string;
    domainLabel: string;
    domain: string;
    /** Shown when the domain has SSO */
    found: string;
    submitLabel: string;
    help: string;
  };
  visual: { title: string; body: string };
};

export const defaultSignInData: SignInData = {
  product: "Harbor",
  email: "elena@northwind.io",
  providers: [
    { id: "google", label: "Continue with Google", mark: "Google" },
    { id: "microsoft", label: "Continue with Microsoft", mark: "Microsoft" },
  ],
  ssoLabel: "Sign in with SAML SSO",
  form: {
    title: "Sign in to Harbor",
    description: "Welcome back. Use your work email or company account.",
    emailLabel: "Work email",
    emailHint: "We will email you a magic link and a 6-digit code.",
    submitLabel: "Continue with email",
    legal: "By continuing you agree to the Terms of service and the Privacy policy.",
  },
  sent: {
    title: "Check your email",
    description: "We sent a sign-in link to {email}. It works once and expires in 15 minutes.",
    mailApps: [
      { id: "gmail", label: "Open Gmail", href: "https://mail.google.com" },
      { id: "outlook", label: "Open Outlook", href: "https://outlook.office.com" },
    ],
    codeHint: "On another device? Use the 6-digit code from the same email.",
    codeLabel: "Enter code",
    resendSeconds: 42,
    differentEmailLabel: "Use a different email",
  },
  otp: {
    title: "Enter your code",
    description: "We sent a 6-digit code to {email}. Paste it or type it below.",
    submitLabel: "Verify and sign in",
    trustLabel: "Trust this device for 30 days",
    resendSeconds: 30,
    prefill: "893",
  },
  expired: {
    title: "This sign-in link has expired",
    description: "Links work once and last 15 minutes. The one sent at 10:12 is no longer valid.",
    hint: "We will send a fresh link to the same address.",
    submitLabel: "Send a new link",
    codeLabel: "Enter a code instead",
  },
  sso: {
    title: "Sign in with SSO",
    description: "Enter your company domain and we will send you to your identity provider.",
    domainLabel: "Company domain",
    domain: "northwind.io",
    found: "SAML SSO is set up for {domain}.",
    submitLabel: "Continue with SSO",
    help: "Not sure about your domain? Ask your workspace admin, or sign in with email instead.",
  },
  visual: {
    title: "Your whole team, in one workspace",
    body: "Northwind's 64 members, their roles and the agents they own, right where you left them.",
  },
};
