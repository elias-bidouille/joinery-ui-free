"use client";

import { useId, useRef, useState, type ComponentProps } from "react";
import { AnimatePresence, MotionConfig, motion, type Transition } from "motion/react";
import { Check, CircleAlert, Eye, EyeOff, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/joinery/button/button";
import { controlClassName, useInvalidShake, type InputSize } from "@/components/joinery/input/input";

// Motion: the box is Input's. The eye icon swaps with a blur pop. Each strength segment fills from
// the left on a spring and takes the colour of the level; the level word rolls in. A rule that
// turns met pops its check in; in "missing" mode the met rule folds away and the list closes up.
// Reduced motion keeps fades only.
const POP: Transition = { type: "spring", stiffness: 520, damping: 30, mass: 0.6 };
const FILL: Transition = { type: "spring", stiffness: 380, damping: 36 };
const SETTLE: Transition = { type: "spring", stiffness: 520, damping: 40 };
const QUICK: Transition = { duration: 0.12, ease: "easeOut" };

export type PasswordRule = {
  id: string;
  /** Shown in the list: "At least 12 characters" */
  label: string;
  /** True when the password meets the rule */
  test: (password: string) => boolean;
};

export const defaultPasswordRules: PasswordRule[] = [
  { id: "length", label: "At least 12 characters", test: (v) => v.length >= 12 },
  { id: "upper", label: "One uppercase letter", test: (v) => /[A-Z]/.test(v) },
  { id: "number", label: "One number", test: (v) => /\d/.test(v) },
  { id: "symbol", label: "One symbol, such as ! or #", test: (v) => /[^A-Za-z0-9]/.test(v) },
];

/** Level names for 0 to 4 filled segments */
export const defaultStrengthLabels = ["Too weak", "Weak", "Fair", "Good", "Strong"] as const;

export type PasswordInputProps = Omit<ComponentProps<"input">, "size" | "type" | "value" | "defaultValue"> & {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Rules checked as the user types. They drive the meter and the list. */
  rules?: PasswordRule[];
  /** Shows the 4 segment strength meter under the box */
  showStrength?: boolean;
  /** "all": every rule, met ones checked. "missing": only the rules still missing. "none": no list. */
  ruleList?: "all" | "missing" | "none";
  /** Level names for 0 to 4 filled segments */
  strengthLabels?: readonly string[];
  /** Starts with the password visible */
  defaultVisible?: boolean;
  size?: InputSize;
  invalid?: boolean;
  /** Class of the inner <input>; `className` styles the wrapper */
  inputClassName?: string;
};

const heights: Record<InputSize, string> = { sm: "h-7", md: "h-8" };
const fills = ["", "bg-danger", "bg-warning", "bg-success", "bg-success"];

/** Score from 0 to 4: the share of rules met, mapped onto the four segments */
export function passwordScore(password: string, rules: PasswordRule[] = defaultPasswordRules) {
  if (!password || rules.length === 0) return 0;
  const met = rules.filter((r) => r.test(password)).length;
  return Math.round((met / rules.length) * 4);
}

/** A password field with a show toggle, an optional strength meter and the rules still missing. */
export function PasswordInput({
  value: valueProp,
  defaultValue = "",
  onValueChange,
  onChange,
  rules = defaultPasswordRules,
  showStrength = false,
  ruleList = "none",
  strengthLabels = defaultStrengthLabels,
  defaultVisible = false,
  size = "md",
  invalid,
  disabled,
  className,
  inputClassName,
  id,
  "aria-invalid": ariaInvalid,
  "aria-describedby": describedBy,
  ...props
}: PasswordInputProps) {
  const [inner, setInner] = useState(defaultValue);
  const value = valueProp ?? inner;
  const [visible, setVisible] = useState(defaultVisible);
  const isInvalid = invalid ?? (ariaInvalid === true || ariaInvalid === "true");
  const scope = useInvalidShake<HTMLSpanElement>(isInvalid);
  const inputRef = useRef<HTMLInputElement>(null);
  const autoId = useId();
  const rulesId = `${id ?? autoId}-rules`;

  const score = passwordScore(value, rules);
  const results = rules.map((r) => ({ ...r, met: value.length > 0 && r.test(value) }));
  const listed = ruleList === "missing" ? results.filter((r) => !r.met) : ruleList === "all" ? results : [];
  const hasList = ruleList !== "none";

  return (
    <MotionConfig reducedMotion="user">
      <div data-slot="password-input" className={cn("flex w-full flex-col gap-2", className)}>
        <span
          ref={scope}
          data-invalid={isInvalid}
          data-disabled={!!disabled}
          onMouseDown={(e) => {
            const t = e.target as HTMLElement;
            if (disabled || t === inputRef.current || t.closest("button")) return;
            e.preventDefault();
            inputRef.current?.focus();
          }}
          className={"text-body " + cn(controlClassName, "flex w-full cursor-text items-center gap-1.5 pl-2.5", size === "sm" ? "pr-0.5" : "pr-1", heights[size])}
        >
          <input
            ref={inputRef}
            id={id}
            type={visible ? "text" : "password"}
            autoComplete="new-password"
            spellCheck={false}
            disabled={disabled}
            value={value}
            onChange={(e) => {
              if (valueProp === undefined) setInner(e.target.value);
              onValueChange?.(e.target.value);
              onChange?.(e);
            }}
            aria-invalid={isInvalid || undefined}
            aria-describedby={[describedBy, hasList ? rulesId : undefined].filter(Boolean).join(" ") || undefined}
            className={
              "text-body " +
              cn("h-full min-w-0 flex-1 bg-transparent text-inherit outline-none placeholder:text-placeholder disabled:cursor-not-allowed", inputClassName)
            }
            {...props}
          />
          <AnimatePresence initial={false}>
            {isInvalid ? (
              <motion.span
                key="alert"
                initial={{ opacity: 0, scale: 0.5, filter: "blur(2px)" }}
                animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
                exit={{ opacity: 0, scale: 0.5, filter: "blur(2px)", transition: QUICK }}
                transition={POP}
                className="flex shrink-0"
              >
                <CircleAlert aria-hidden className="size-4 text-danger" />
              </motion.span>
            ) : null}
          </AnimatePresence>
          <Button
            variant="ghost"
            size="sm"
            iconOnly
            disabled={disabled}
            aria-label={visible ? "Hide password" : "Show password"}
            aria-pressed={visible}
            onClick={() => setVisible((v) => !v)}
            icon={
              <AnimatePresence initial={false} mode="popLayout">
                <motion.span
                  key={visible ? "hide" : "show"}
                  initial={{ opacity: 0, scale: 0.5, filter: "blur(2px)" }}
                  animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
                  exit={{ opacity: 0, scale: 0.5, filter: "blur(2px)", transition: QUICK }}
                  transition={POP}
                  className="inline-flex"
                >
                  {visible ? <EyeOff /> : <Eye />}
                </motion.span>
              </AnimatePresence>
            }
          />
        </span>

        {showStrength ? (
          <div className="flex flex-col gap-1.5">
            <div className="grid grid-cols-4 gap-1" aria-hidden>
              {[1, 2, 3, 4].map((i) => (
                <span key={i} className="relative h-1 overflow-hidden rounded-full bg-border">
                  <motion.span
                    initial={false}
                    animate={{ scaleX: score >= i ? 1 : 0 }}
                    transition={{ ...FILL, delay: score >= i ? (i - 1) * 0.03 : 0 }}
                    className={cn("absolute inset-0 origin-left rounded-full transition-colors duration-200 motion-reduce:transition-none", fills[score] || "bg-danger")}
                  />
                </span>
              ))}
            </div>
            <p className="text-small flex h-4 items-center gap-1 text-muted-foreground" aria-live="polite">
              <span>Strength</span>
              <AnimatePresence initial={false} mode="popLayout">
                <motion.span
                  key={value ? score : "empty"}
                  initial={{ opacity: 0, y: 4, filter: "blur(2px)" }}
                  animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                  exit={{ opacity: 0, y: -4, filter: "blur(2px)", transition: QUICK }}
                  transition={SETTLE}
                  className="font-medium text-ink"
                >
                  {value ? strengthLabels[score] : "Not set"}
                </motion.span>
              </AnimatePresence>
            </p>
          </div>
        ) : null}

        {hasList ? (
          <ul id={rulesId} aria-label="Password rules" className="flex flex-col">
            <AnimatePresence initial={false}>
              {listed.map((r) => (
                <motion.li
                  key={r.id}
                  layout="position"
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0, transition: { ...SETTLE, opacity: QUICK } }}
                  transition={SETTLE}
                  className="overflow-hidden"
                >
                  <span className={"text-small " + cn("flex h-5 items-center gap-1.5 transition-colors duration-200", r.met ? "text-muted-foreground" : "text-ink")}>
                    <span className="relative flex size-3.5 shrink-0 items-center justify-center text-muted-foreground [&_svg]:size-3.5">
                      <AnimatePresence initial={false} mode="popLayout">
                        <motion.span
                          key={r.met ? "met" : "missing"}
                          initial={{ opacity: 0, scale: 0.4, filter: "blur(2px)" }}
                          animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
                          exit={{ opacity: 0, scale: 0.4, filter: "blur(2px)", transition: QUICK }}
                          transition={POP}
                          className={cn("inline-flex", r.met && "text-ink")}
                        >
                          {r.met ? <Check strokeWidth={2.5} /> : <X />}
                        </motion.span>
                      </AnimatePresence>
                    </span>
                    {r.label}
                    <span className="sr-only">{r.met ? ", done" : ", missing"}</span>
                  </span>
                </motion.li>
              ))}
            </AnimatePresence>
            {ruleList === "missing" && listed.length === 0 && value ? (
              <motion.li initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-small flex h-5 items-center gap-1.5 text-muted-foreground">
                <Check strokeWidth={2.5} className="size-3.5 text-ink" />
                Every rule is met
              </motion.li>
            ) : null}
          </ul>
        ) : null}
      </div>
    </MotionConfig>
  );
}
