"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useAuth, useClerk, useSignUp } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import { Mail, UserRound, LockKeyhole } from "lucide-react";
import {
  AuthDivider,
  AuthError,
  AuthFooter,
  AuthInput,
  getClerkErrorMessage,
  GoogleAuthButton,
  PasswordInput,
} from "./AuthPrimitives";

export default function SignupForm() {
  const { isLoaded, signUp } = useSignUp();
  const clerk = useClerk();
  const { isLoaded: authLoaded, isSignedIn } = useAuth();
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [verificationCode, setVerificationCode] = useState("");
  const [step, setStep] = useState<"details" | "verify">("details");
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  useEffect(() => {
    if (authLoaded && isSignedIn) router.replace("/");
  }, [authLoaded, isSignedIn, router]);

  const activateSession = async (sessionId: string | null) => {
    if (!sessionId) {
      setError("Your account is ready, but a session could not be started.");
      return;
    }
    await clerk.setActive({ session: sessionId });
    router.replace("/");
    router.refresh();
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!isLoaded || !signUp) return;
    setError("");

    if (step === "details" && password !== confirmPassword) {
      setError("Your passwords do not match.");
      return;
    }
    if (step === "details" && !acceptedTerms) {
      setError("Please agree to the Terms and Privacy Policy to continue.");
      return;
    }

    setPending(true);
    try {
      if (step === "details") {
        const [firstName, ...lastNameParts] = fullName.trim().split(/\s+/);
        const result = await signUp.create({
          emailAddress: email.trim(),
          password,
          firstName,
          ...(lastNameParts.length > 0
            ? { lastName: lastNameParts.join(" ") }
            : {}),
          legalAccepted: true,
        }); 
        
        if (result.status === "complete") {
          await activateSession(result.createdSessionId);
        } else if (result.unverifiedFields.includes("email_address")) {
          await result.prepareEmailAddressVerification({ strategy: "email_code" });
          setStep("verify");
        } else {
          setError("Clerk requires additional account details before continuing.");
        }
      } else {
        const result = await signUp.attemptEmailAddressVerification({
          code: verificationCode.trim(),
        });
        if (result.status === "complete") {
          await activateSession(result.createdSessionId);
        } else {
          setError("Email verification is not complete. Check the code and try again.");
        }
      }
    } catch (caughtError) {
      setError(getClerkErrorMessage(caughtError));
    } finally {
      setPending(false);
    }
  };

  const beginGoogleSignUp = async () => {
    if (!isLoaded || !signUp) return;
    setPending(true);
    setError("");
    try {
      await signUp.authenticateWithRedirect({
        strategy: "oauth_google",
        redirectUrl: "/sign-in/sso-callback",
        redirectUrlComplete: "/",
      });
    } catch (caughtError) {
      setError(getClerkErrorMessage(caughtError));
      setPending(false);
    }
  };

  return (
    <section aria-labelledby="signup-title">
      <div className="mb-6">
        <h2
          id="signup-title"
          className="text-[30px] font-semibold leading-tight tracking-[-0.035em] text-[#111111]"
        >
          {step === "verify" ? "Verify your email" : "Create your account"}
        </h2>
        <p className="mt-2 text-sm leading-5 text-[#777777]">
          {step === "verify"
            ? `Enter the code sent to ${email}.`
            : "Start tracking your expenses in minutes."}
        </p>
      </div>

      <form className="space-y-4" onSubmit={handleSubmit}>
        {step === "details" ? (
          <>
            <AuthInput
              id="signup-full-name"
              label="Full Name"
              icon={UserRound}
              placeholder="Your full name"
              autoComplete="name"
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
              required
            />
            <AuthInput
              id="signup-email"
              label="Email"
              icon={Mail}
              type="email"
              placeholder="you@example.com"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
            <div>
              <PasswordInput
                id="signup-password"
                label="Password"
                placeholder="Create a password"
                autoComplete="new-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
              <p className="mt-1.5 text-[11px] leading-4 text-[#858585]">
                Use 8 or more characters with a number and a symbol.
              </p>
            </div>
            <PasswordInput
              id="signup-confirm-password"
              label="Confirm Password"
              placeholder="Re-enter your password"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
            />
            <label className="flex cursor-pointer items-start gap-2 pt-0.5 text-xs leading-5 text-[#696969]">
              <input
                type="checkbox"
                checked={acceptedTerms}
                onChange={(event) => setAcceptedTerms(event.target.checked)}
                className="mt-1 h-3.5 w-3.5 shrink-0 rounded border-[#bdbdbd] accent-[#111111]"
              />
              <span>
                I agree to the{" "}
                <a
                  href="/terms"
                  className="font-medium text-[#222222] underline underline-offset-2"
                >
                  Terms
                </a>{" "}
                and{" "}
                <a
                  href="/privacy"
                  className="font-medium text-[#222222] underline underline-offset-2"
                >
                  Privacy Policy
                </a>
                .
              </span>
            </label>
          </>
        ) : (
          <AuthInput
            id="signup-verification-code"
            label="Email verification code"
            icon={LockKeyhole}
            placeholder="Enter your code"
            inputMode="numeric"
            autoComplete="one-time-code"
            value={verificationCode}
            onChange={(event) => setVerificationCode(event.target.value)}
            required
          />
        )}

        {error ? <AuthError message={error} /> : null}

        <button
          type="submit"
          disabled={pending || !isLoaded}
          className="flex h-11 w-full items-center justify-center rounded-md bg-[#111111] px-4 text-sm font-semibold text-white transition hover:bg-[#2b2b2b] disabled:cursor-wait disabled:opacity-60"
        >
          {pending
            ? "Please wait…"
            : step === "details"
              ? "Create account"
              : "Verify email"}
        </button>

        {step === "details" ? (
          <>
            <AuthDivider />
            <GoogleAuthButton
              onClick={beginGoogleSignUp}
              disabled={pending || !isLoaded}
            />
          </>
        ) : null}
      </form>

      <div className="mt-6">
        <AuthFooter
          prompt="Already have an account?"
          linkText="Log in"
          href="/sign-in"
        />
      </div>
    </section>
  );
}
