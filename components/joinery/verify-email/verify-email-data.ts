export type VerifyEmailStep = "code" | "error" | "verified" | "change-email";

/** Every text of the Verify email block, so a product swaps copy without touching JSX */
export type VerifyEmailData = {
  product: string;
  email: string;
  /** The code the demo accepts when no onVerify is passed */
  demoCode: string;
  code: {
    title: string;
    /** {email} is replaced */
    description: string;
    submitLabel: string;
    resendSeconds: number;
    changeEmailLabel: string;
    hint: string;
    /** Digits already typed on mount */
    prefill: string;
  };
  error: {
    /** {tries} is replaced */
    message: string;
    tries: number;
    /** The wrong code shown in the error state */
    prefill: string;
  };
  verified: {
    title: string;
    description: string;
    chipLabel: string;
    submitLabel: string;
  };
  changeEmail: {
    title: string;
    description: string;
    emailLabel: string;
    hint: string;
    submitLabel: string;
    backLabel: string;
  };
  aside: { title: string; body: string };
};

export const defaultVerifyEmailData: VerifyEmailData = {
  product: "Harbor",
  email: "elena@northwind.io",
  demoCode: "482913",
  code: {
    title: "Verify your email",
    description: "We sent a 6-digit code to {email}. Enter it to finish setting up Northwind.",
    submitLabel: "Verify email",
    resendSeconds: 30,
    changeEmailLabel: "Change email",
    hint: "The code expires in 10 minutes. Can't find it? Look in spam or promotions.",
    prefill: "482",
  },
  error: {
    message: "That code didn't work. {tries} tries left.",
    tries: 2,
    prefill: "481923",
  },
  verified: {
    title: "Email verified",
    description: "elena@northwind.io is confirmed. Invites, receipts and agent approvals will reach you there.",
    chipLabel: "Verified",
    submitLabel: "Continue to Northwind",
  },
  changeEmail: {
    title: "Change your email",
    description: "We will send a new code to this address. The old one stops working.",
    emailLabel: "Work email",
    hint: "Use the address your team knows you by.",
    submitLabel: "Send code",
    backLabel: "Back",
  },
  aside: {
    title: "Your team is waiting in Northwind",
    body: "Once your email is confirmed, Tomas and Priya can add you to projects and agents can ask you before they act.",
  },
};
