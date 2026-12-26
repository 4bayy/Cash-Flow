import { SignIn } from "@clerk/nextjs";
import { Suspense } from "react";

export default function SignInPage() {
  return (
    <div className="flex min-h-screen items-center justify-center">
      <Suspense>
         <SignIn
          appearance={{
            options: { socialButtonsPlacement: "bottom" },
            variables: { colorPrimary: "#111111", borderRadius: "0.5rem" },
            elements: {
              rootBox: { width: "100%" },
              cardBox: { width: "100%", boxShadow: "none", border: "none" },
              card: { boxShadow: "none", padding: 0, background: "transparent" },
              header: { textAlign: "left" },
              footer: { background: "transparent" },
            },
          }}
        />
      </Suspense>
    </div>
  );
}
