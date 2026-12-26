import { ClerkProvider } from "@clerk/nextjs";
import type { Metadata } from "next";
import "./globals.css";
import AppShell from "@/components/AppShell";
import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "Expense Tracker",
  description: "Track your spending with simple add, edit and delete.",
};

export default async  function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { userId} = await auth();
  console.log(userId);
  if (!userId) {
    redirect("/sign-in");
  }

  return (
    <html lang="en">
      <body>
        <ClerkProvider
          localization={{
            signIn: {
              start: {
                title: "Welcome back",
                subtitle: "Log in to manage your expenses and accounts.",
              },
            },
          }}
        >
          <AppShell>{children}</AppShell>
        </ClerkProvider>
      </body>
    </html>
  );
}
