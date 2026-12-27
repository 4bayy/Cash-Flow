import AuthLayout from "@/app/(auth)/AuthLayout";
import LoginForm from "@/components/auth/LoginForm";

export default function SignInPage() {
  return (
    <AuthLayout>
      <LoginForm />
    </AuthLayout>
  );
}
