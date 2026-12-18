"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

export default function AdminLoginPage() {
  const router = useRouter();
  const [form, setForm] = useState({ username: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (!res.ok) throw new Error((await res.json()).error ?? "Login failed");
      router.push("/admin");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <form onSubmit={submit} className="w-full max-w-sm rounded-sm bg-paper p-6 text-ink shadow-2xl">
        <p className="font-type text-2xl">CASE FILE</p>
        <p className="font-mono text-xs uppercase tracking-wider text-ink-faint">Records office</p>
        <label className="mt-6 block text-sm text-ink-soft">
          Username
          <input
            value={form.username}
            onChange={(e) => setForm((f) => ({ ...f, username: e.target.value }))}
            autoComplete="username"
            required
            className="mt-1 w-full rounded-sm border border-paper-line bg-white/60 px-3 py-2 text-ink outline-none focus:border-ink"
          />
        </label>
        <label className="mt-4 block text-sm text-ink-soft">
          Password
          <input
            type="password"
            value={form.password}
            onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
            autoComplete="current-password"
            required
            className="mt-1 w-full rounded-sm border border-paper-line bg-white/60 px-3 py-2 text-ink outline-none focus:border-ink"
          />
        </label>
        {error && <p className="mt-3 text-sm text-stamp">{error}</p>}
        <button
          disabled={loading}
          className="mt-6 flex w-full items-center justify-center gap-2 rounded-sm bg-ink py-2.5 font-medium text-paper hover:bg-ink-soft disabled:opacity-50"
        >
          {loading && <Loader2 className="h-4 w-4 animate-spin" />} Sign in
        </button>
      </form>
    </main>
  );
}
