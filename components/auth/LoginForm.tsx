"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useAuth, useClerk, useSignIn } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import { LockKeyhole, Mail } from "lucide-react";
import {
  AuthDivider,
  AuthError,
  AuthFooter,
  AuthInput,
  getClerkErrorMessage,
  GoogleAuthButton,
  PasswordInput,
} from "./AuthPrimitives";

type LoginStep =
  | "password"
  | "verify"
  | "reset-email"
  | "reset-code"
  | "new-password";
type CodeStrategy =
  | "email_code"
  | "phone_code"
  | "totp"
  | "backup_code"
  | "reset_password_email_code";

export default function LoginForm() {
  const { isLoaded, signIn } = useSignIn();
  const clerk = useClerk();
  const { isLoaded: authLoaded, isSignedIn } = useAuth();
  const router = useRouter();
  const [step, setStep] = useState<LoginStep>("password");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [codeStrategy, setCodeStrategy] = useState<CodeStrategy>("email_code");
  const [codeFactor, setCodeFactor] = useState<"first" | "second" | "reset">("first");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  useEffect(() => {
    if (authLoaded && isSignedIn) router.replace("/");
  }, [authLoaded, isSignedIn, router]);

  const activateSession = async (sessionId: string | null) => {
    if (!sessionId) {
      setError("Your sign-in is complete, but a session could not be started.");
      return;
    }
    await clerk.setActive({ session: sessionId });
    router.replace("/");
    router.refresh();
  };

  const beginSecondFactor = async (currentSignIn: NonNullable<typeof signIn>) => {
    const factors = currentSignIn.supportedSecondFactors ?? [];
    const factor =
      factors.find((item) => item.strategy === "totp") ??
      factors.find((item) => item.strategy === "backup_code") ??
      factors.find((item) => item.strategy === "email_code") ??
      factors.find((item) => item.strategy === "phone_code");
    if (!factor) {
      setError("Your account needs another verification step. Try signing in again.");
      return;
    }

    if (factor.strategy === "email_code") {
      await currentSignIn.prepareSecondFactor({
        strategy: "email_code",
        emailAddressId: factor.emailAddressId,
      });
    } else if (factor.strategy === "phone_code") {
      await currentSignIn.prepareSecondFactor({
        strategy: "phone_code",
        phoneNumberId: factor.phoneNumberId,
      });
    }

    setCodeStrategy(factor.strategy);
    setCodeFactor("second");
    setStep("verify");
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!isLoaded || !signIn) return;

    setPending(true);
    setError("");

    try {
      if (step === "password") {
        const result = await signIn.create({
          strategy: "password",
          identifier: email.trim(),
          password,
        });

        if (result.status === "complete") {
          await activateSession(result.createdSessionId);
        } else if (result.status === "needs_first_factor") {
          const factor = result.supportedFirstFactors?.find(
            (item) => item.strategy === "email_code",
          );
          if (!factor) {
            setError("Your account requires a verification method that is not available here.");
            return;
          }
          await result.prepareFirstFactor({
            strategy: "email_code",
            emailAddressId: factor.emailAddressId,
          });
          setCodeStrategy("email_code");
          setCodeFactor("first");
          setStep("verify");
        } else if (result.status === "needs_second_factor") {
          await beginSecondFactor(result);
        } else {
          setError("Clerk requires an additional sign-in step. Please try again.");
        }
      } else if (step === "reset-email") {
        const result = await signIn.create({ identifier: email.trim() });
        const factor = result.supportedFirstFactors?.find(
          (item) => item.strategy === "reset_password_email_code",
        );
        if (!factor) {
          setError("Password reset by email is not enabled for this account.");
          return;
        }
        await result.prepareFirstFactor({
          strategy: "reset_password_email_code",
          emailAddressId: factor.emailAddressId,
        });
        setCodeStrategy("reset_password_email_code");
        setCodeFactor("reset");
        setStep("reset-code");
      } else if (step === "reset-code") {
        const result = await signIn.attemptFirstFactor({
          strategy: "reset_password_email_code",
          code: code.trim(),
        });
        if (result.status === "needs_new_password") {
          setStep("new-password");
        } else if (result.status === "complete") {
          await activateSession(result.createdSessionId);
        } else {
          setError("The password reset could not be verified. Request a new code and try again.");
        }
      } else if (step === "new-password") {
        const result = await signIn.resetPassword({ password: newPassword });
        if (result.status === "complete") {
          await activateSession(result.createdSessionId);
        } else {
          setError("Your password was updated, but sign-in needs another step. Please log in.");
          setStep("password");
        }
      } else {
        const result =
          codeFactor === "second"
            ? codeStrategy === "email_code"
              ? await signIn.attemptSecondFactor({
                  strategy: "email_code",
                  code: code.trim(),
                })
              : codeStrategy === "phone_code"
                ? await signIn.attemptSecondFactor({
                    strategy: "phone_code",
                    code: code.trim(),
                  })
                : codeStrategy === "totp"
                  ? await signIn.attemptSecondFactor({
                      strategy: "totp",
                      code: code.trim(),
                    })
                  : await signIn.attemptSecondFactor({
                      strategy: "backup_code",
                      code: code.trim(),
                    })
            : await signIn.attemptFirstFactor({
                strategy: "email_code",
                code: code.trim(),
              });

        if (result.status === "complete") {
          await activateSession(result.createdSessionId);
        } else if (result.status === "needs_second_factor") {
          await beginSecondFactor(result);
        } else {
          setError("That verification code could not be confirmed. Check it and try again.");
        }
      }
    } catch (caughtError) {
      setError(getClerkErrorMessage(caughtError));
    } finally {
      setPending(false);
    }
  };

  const beginGoogleSignIn = async () => {
    if (!isLoaded || !signIn) return;
    setPending(true);
    setError("");
    try {
      await signIn.authenticateWithRedirect({
        strategy: "oauth_google",
        redirectUrl: "/sign-in/sso-callback",
        redirectUrlComplete: "/",
      });
    } catch (caughtError) {
      setError(getClerkErrorMessage(caughtError));
      setPending(false);
    }
  };

  const beginForgotPassword = () => {
    setError("");
    setStep("reset-email");
  };

  const heading =
    step === "reset-email"
      ? "Reset your password"
      : step === "reset-code"
        ? "Check your email"
        : step === "new-password"
          ? "Choose a new password"
          : step === "verify"
            ? "Verify your account"
            : "Welcome back";
  const description =
    step === "reset-email"
      ? "Enter your email and we’ll send you a reset code."
      : step === "reset-code"
        ? `Enter the code sent to ${email}.`
        : step === "new-password"
          ? "Choose a new password for your account."
          : step === "verify"
            ? "Enter the verification code to finish signing in."
            : "Log in to manage your expenses and accounts.";

  return (
    <section aria-labelledby="login-title">
      <div className="mb-7">
        <h2
          id="login-title"
          className="text-[30px] font-semibold leading-tight tracking-[-0.035em] text-[#111111]"
        >
          {heading}
        </h2>
        <p className="mt-2 text-sm leading-5 text-[#777777]">{description}</p>
      </div>

      <form className="space-y-5" onSubmit={handleSubmit}>
        {step === "password" || step === "reset-email" ? (
          <AuthInput
            id="login-email"
            label="Email"
            icon={Mail}
            type="email"
            placeholder="abhay@example.com"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
        ) : null}

        {step === "password" ? (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label
                htmlFor="login-password"
                className="block text-[13px] font-medium leading-4 text-[#202020]"
              >
                Password
              </label>
              <button
                type="button"
                onClick={beginForgotPassword}
                className="text-xs font-medium text-[#222222] hover:underline"
              >
                Forgot password?
              </button>
            </div>
            <PasswordInput
              id="login-password"
              label=""
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </div>
        ) : null}

        {step === "verify" || step === "reset-code" ? (
          <AuthInput
            id="verification-code"
            label="Verification code"
            icon={LockKeyhole}
            placeholder="Enter your code"
            inputMode="numeric"
            autoComplete="one-time-code"
            value={code}
            onChange={(event) => setCode(event.target.value)}
            required
          />
        ) : null}

        {step === "new-password" ? (
          <PasswordInput
            id="new-password"
            label="New password"
            placeholder="Create a new password"
            autoComplete="new-password"
            value={newPassword}
            onChange={(event) => setNewPassword(event.target.value)}
          />
        ) : null}

        {error ? <AuthError message={error} /> : null}

        <button
          type="submit"
          disabled={pending || !isLoaded}
          className="flex h-11 w-full items-center justify-center rounded-md bg-[#111111] px-4 text-sm font-semibold text-white transition hover:bg-[#2b2b2b] disabled:cursor-wait disabled:opacity-60"
        >
          {pending
            ? "Please wait…"
            : step === "password"
              ? "Log in"
              : step === "reset-email"
                ? "Send reset code"
                : step === "reset-code"
                  ? "Verify code"
                  : step === "new-password"
                    ? "Update password"
                    : "Verify and log in"}
        </button>

        {step !== "verify" &&
        step !== "reset-code" &&
        step === "password" ? (
          <>
            <AuthDivider />
            <GoogleAuthButton onClick={beginGoogleSignIn} disabled={pending || !isLoaded} />
          </>
        ) : null}
      </form>

      {(step === "reset-email" || step === "reset-code" || step === "new-password") && (
        <button
          type="button"
          onClick={() => {
            setStep("password");
            setCode("");
            setError("");
          }}
          className="mt-5 w-full text-center text-sm text-[#555555] hover:text-black hover:underline"
        >
          Back to log in
        </button>
      )}

      <div className="mt-6">
        <AuthFooter
          prompt="Don’t have an account?"
          linkText="Sign up"
          href="/sign-up"
        />
      </div>
    </section>
  );
}
