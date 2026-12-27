import AuthLayout from "@/app/(auth)/AuthLayout";
import SignupForm from "@/components/auth/SignupForm";

export default function SignUpPage() {
  return (
    <AuthLayout>
      <SignupForm />
    </AuthLayout>
  );
}
