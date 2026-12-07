export type ProfileValues = {
  name: string;
  email: string;
  jobTitle: string;
  timezone: string;
  language: string;
  /** How agents address you */
  addressAs: string;
  askWhen: string;
  quietHours: boolean;
};

export const defaultProfileValues: ProfileValues = {
  name: "Elena Marsh",
  email: "elena@northwind.io",
  jobTitle: "Head of Operations",
  timezone: "america-chicago",
  language: "en-us",
  addressAs: "Elena",
  askWhen: "risky-200",
  quietHours: true,
};

export const profileTimezones = [
  { value: "america-los-angeles", label: "Pacific Time, Los Angeles (UTC-8)" },
  { value: "america-denver", label: "Mountain Time, Denver (UTC-7)" },
  { value: "america-chicago", label: "Central Time, Chicago (UTC-6)" },
  { value: "america-new-york", label: "Eastern Time, New York (UTC-5)" },
  { value: "europe-london", label: "London (UTC+0)" },
  { value: "europe-paris", label: "Paris, Berlin (UTC+1)" },
];

export const profileLanguages = [
  { value: "en-us", label: "English (United States)" },
  { value: "en-gb", label: "English (United Kingdom)" },
  { value: "fr-fr", label: "French (France)" },
  { value: "de-de", label: "German (Germany)" },
  { value: "es-es", label: "Spanish (Spain)" },
];

export const askWhenOptions = [
  { value: "always", label: "Before every action" },
  { value: "risky-200", label: "Risky actions or over $200" },
  { value: "risky", label: "Risky actions only" },
  { value: "never", label: "Never, report after" },
];

export const defaultProfileCopy = {
  header: { title: "Profile", description: "How you appear to teammates and agents across Northwind.", aside: "Updated Nov 2" },
  details: { title: "Personal details", aside: "Visible to all 64 members" },
  photo: { label: "Photo", description: "Shown on comments, approvals and runs", upload: "Upload photo", remove: "Remove", hint: "PNG or JPG, at least 256 px, up to 4 MB" },
  email: { description: "Used to sign in and for agent notifications", changing: "Changing it sends a confirmation link", invalid: "Enter a full address, like elena@northwind.io", verified: "Verified" },
  timezoneDescription: "Agents schedule runs and quiet hours in it",
  agents: {
    title: "Personal agent preferences",
    addressHint: "Used in messages, drafts and approval requests",
    askHint: "Billing agent asked you about a $240 refund today",
    quietTitle: "Quiet hours",
    quietHint: "7:00 PM to 8:00 AM, Central Time. Agents hold routine asks until morning, escalations still reach you.",
    footer: "Applies to all 4 agents in Northwind",
  },
  preview: { title: "How teammates see you", role: "Owner", localTime: "10:40 AM" },
  saveBar: { title: "Unsaved changes", fixEmail: "fix the email to save" },
};

/* ---------------------------------------------------------------------------------------------
 * Account section: sign-in and security
 * -------------------------------------------------------------------------------------------*/

export type AccountSession = { id: string; device: "desktop" | "phone"; name: string; place: string; when: string; current?: boolean };
export type LoginMethod = { id: string; name: string; detail?: string; primary?: boolean; mark?: string };

export const defaultAccountData = {
  header: { title: "Account", description: "Sign-in, security and active sessions for elena@northwind.io.", aside: "Owner of Northwind" },
  password: {
    title: "Password",
    aside: "Last changed Jul 8",
    current: "harbor-tide-2025",
    next: "Northwind-ops-2026!",
    strongMessage: "Strong: 18 characters, mixes words, numbers and a symbol",
    match: "Matches the new password",
    footer: "Other sessions sign out, you stay signed in here",
    submit: "Update password",
  },
  sessions: {
    title: "Sessions",
    aside: "3 active",
    action: "View all sessions",
    items: [
      { id: "s1", device: "desktop", name: "Chrome on macOS", place: "Chicago, US", when: "This device", current: true },
      { id: "s2", device: "phone", name: "Safari on iPhone", place: "Chicago, US", when: "2 hours ago" },
      { id: "s3", device: "desktop", name: "Firefox on Windows", place: "Toronto, Canada", when: "Nov 11" },
    ] as AccountSession[],
  },
  twoFactor: {
    title: "Two-factor authentication",
    status: "On",
    rows: [
      { id: "app", name: "Authenticator app", detail: "Added Mar 4, 2026, asked at each new sign-in" },
      { id: "codes", name: "Backup codes", detail: "8 of 10 left, last used Aug 19" },
    ],
    footer: "Required for owners and admins",
    action: "Manage",
  },
  logins: {
    title: "Login methods",
    aside: "2 connected",
    items: [
      { id: "password", name: "Email and password", detail: "elena@northwind.io", primary: true },
      { id: "google", name: "Google", detail: "Connected Jan 12, same email", mark: "Google" },
    ] as LoginMethod[],
    footer: "Keep at least one way to sign in",
  },
};
