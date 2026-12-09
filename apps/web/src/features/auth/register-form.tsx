"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input, PasswordInput } from "@/components/ui/field";
import { PasswordStrengthMeter } from "@/components/ui/password-strength";
import { ApiError } from "@/lib/api/client";
import { isValidEmail, passwordStrength } from "@/lib/validation";
import { useAuth } from "./auth-context";
import { FormError } from "./login-form";

type Errors = Partial<Record<"full_name" | "email" | "password" | "confirm_password" | "terms", string>>;

export function RegisterForm() {
  const { register } = useAuth();
  const router = useRouter();
  const [form, setForm] = useState({ full_name: "", email: "", password: "", confirm_password: "" });
  const [terms, setTerms] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [key]: e.target.value }));

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const next: Errors = {};
    if (form.full_name.trim().length < 2) next.full_name = "Enter your full name";
    if (!isValidEmail(form.email)) next.email = "Enter a valid email address";
    if (!passwordStrength(form.password).meetsMinimum) next.password = "Use 8+ characters with at least one letter and one number";
    if (form.confirm_password !== form.password) next.confirm_password = "Passwords do not match";
    if (!terms) next.terms = "Please accept the terms to continue";
    setErrors(next);
    setFormError(null);
    if (Object.keys(next).length) return;

    setSubmitting(true);
    try {
      await register({ ...form, full_name: form.full_name.trim(), email: form.email.trim() });
      router.replace("/");
    } catch (err) {
      if (err instanceof ApiError) {
        setErrors(err.fieldErrors);
        if (err.status === 409) setErrors({ email: err.message });
        else if (!Object.keys(err.fieldErrors).length) setFormError(err.message);
      } else setFormError("Something went wrong. Please try again.");
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      <FormError message={formError} />
      <Field label="Full name" error={errors.full_name}>
        {(p) => <Input {...p} autoComplete="name" placeholder="Ada Lovelace" value={form.full_name} onChange={set("full_name")} autoFocus />}
      </Field>
      <Field label="Email" error={errors.email}>
        {(p) => <Input {...p} type="email" autoComplete="email" placeholder="you@example.com" value={form.email} onChange={set("email")} />}
      </Field>
      <div className="space-y-2">
        <Field label="Password" error={errors.password}>
          {(p) => <PasswordInput {...p} autoComplete="new-password" placeholder="Create a password" value={form.password} onChange={set("password")} />}
        </Field>
        <PasswordStrengthMeter password={form.password} />
      </div>
      <Field label="Confirm password" error={errors.confirm_password}>
        {(p) => <PasswordInput {...p} autoComplete="new-password" placeholder="Repeat your password" value={form.confirm_password} onChange={set("confirm_password")} />}
      </Field>
      <div>
        <label className="flex cursor-pointer items-start gap-2 text-sm text-muted">
          <input type="checkbox" checked={terms} onChange={(e) => setTerms(e.target.checked)} className="mt-0.5 h-4 w-4 accent-primary" />
          <span>I agree to the <span className="font-medium text-foreground">Terms of Service</span> and <span className="font-medium text-foreground">Privacy Policy</span>.</span>
        </label>
        {errors.terms && <p role="alert" className="mt-1.5 text-xs text-danger">{errors.terms}</p>}
      </div>
      <Button type="submit" size="lg" className="w-full" loading={submitting}>
        {submitting ? "Creating account…" : "Create account"}
      </Button>
    </form>
  );
}
