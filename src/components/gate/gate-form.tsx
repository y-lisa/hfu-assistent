"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";

export function GateForm() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      const res = await fetch("/api/gate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { error?: string } | null;
        setError(data?.error ?? "Kunne ikke logge inn. Prøv igjen.");
        return;
      }
      router.replace("/");
      router.refresh();
    } catch {
      setError("Nettverksfeil. Prøv igjen.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form className="flex w-full max-w-sm flex-col gap-4" onSubmit={handleSubmit}>
      <div className="flex flex-col gap-2">
        <label className="text-xs font-medium uppercase tracking-wide text-[--color-text-secondary]">
          Passord
        </label>
        <input
          autoComplete="current-password"
          className="w-full rounded-md border border-[--color-border-default] bg-[--color-bg-surface] px-3 py-2 text-sm text-[--color-text-primary] placeholder:text-[--color-text-tertiary] transition-colors duration-150 hover:border-[--color-border-strong] focus:border-[--color-border-brand] focus:outline-none focus:ring-2 focus:ring-[--color-border-focus] focus:ring-offset-0 disabled:cursor-not-allowed disabled:opacity-40"
          name="password"
          onChange={(ev) => setPassword(ev.target.value)}
          type="password"
          value={password}
          required
        />
      </div>
      <p className="text-xs text-[--color-text-secondary] leading-relaxed">
        Har du ikke passord? Kontakt administrator.
      </p>
      {error ? (
        <p className="text-sm text-[--color-error-text]" role="alert">
          {error}
        </p>
      ) : null}
      <Button className="w-full" disabled={isSubmitting} type="submit">
        {isSubmitting ? "Logger inn..." : "Fortsett"}
      </Button>
    </form>
  );
}
