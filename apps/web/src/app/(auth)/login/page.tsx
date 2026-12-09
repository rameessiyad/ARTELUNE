import type { Metadata } from "next";
import { AuthLayout } from "@/features/auth/auth-layout";
import Link from "next/link";
import { LoginForm } from "@/features/auth/login-form";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <AuthLayout title="Welcome back" subtitle="Sign in to continue to your workspace." footer={<>New to ARTELUNE? <Link href="/register" className="font-medium text-primary hover:underline">Create an account</Link></>}>
      <LoginForm />
    </AuthLayout>
  );
}