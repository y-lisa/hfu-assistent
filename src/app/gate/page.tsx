import { GateForm } from "@/components/gate/gate-form";

export default function GatePage() {
  return (
    <div className="min-h-screen bg-[--color-bg-page] text-[--color-text-primary] flex flex-col items-center justify-center px-6 py-12">
      <div className="w-full max-w-md rounded-lg border border-[--color-border-default] bg-[--color-bg-surface] p-8 shadow-sm">
        <h1 className="text-3xl font-semibold tracking-tight text-[--color-text-primary]">
          HFU Assistent
        </h1>
        <p className="mt-2 text-sm text-[--color-text-secondary] leading-relaxed">
          Skriv inn passordet for å bruke appen.
        </p>
        <div className="mt-8">
          <GateForm />
        </div>
      </div>
    </div>
  );
}
