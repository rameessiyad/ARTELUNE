import type { Metadata } from "next";
import { AuthLayout } from "@/features/auth/auth-layout";
import Link from "next/link";
import { RegisterForm } from "@/features/auth/register-form";

export const metadata: Metadata = { title: "Create account" };

export default function RegisterPage() {
  return (
    <AuthLayout title="Create your account" subtitle="Start designing in your own workspace." footer={<>Already have an account? <Link href="/login" className="font-medium text-primary hover:underline">Sign in</Link></>}>
      <RegisterForm />
    </AuthLayout>
  );
}