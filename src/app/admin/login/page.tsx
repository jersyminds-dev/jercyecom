"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { ArrowLeft, Eye, EyeOff, LockKeyhole, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  clearAdminSessionFlag,
  isAdminLoggedIn,
  loginAdmin,
  verifyAdminSession,
} from "@/lib/store";

export default function AdminLoginPage() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    let cancelled = false;
    if (isAdminLoggedIn()) {
      void verifyAdminSession()
        .then((authenticated) => {
          if (cancelled) return;
          if (authenticated) router.replace("/admin");
          else clearAdminSessionFlag();
        })
        .catch((cause: unknown) => {
          if (!cancelled) {
            setError(
              cause instanceof Error ? cause.message : "Could not verify the admin session.",
            );
          }
        });
    }

    return () => {
      cancelled = true;
    };
  }, [router]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    try {
      if (await loginAdmin(username, password)) router.replace("/admin");
      else setError("The username or password is incorrect.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not sign in to the admin panel.");
    }
  }

  return (
    <main className="admin-interface relative flex min-h-screen items-center justify-center overflow-hidden bg-charcoal px-4 py-10">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(10,92,255,0.22),transparent_55%)]" />
      <div className="relative grid w-full max-w-5xl overflow-hidden rounded-2xl border border-white/10 bg-background shadow-2xl md:grid-cols-[1fr_1.1fr]">
        <aside className="hidden flex-col justify-between bg-charcoal-soft p-10 text-white md:flex">
          <div>
            <Link
              href="/"
              aria-label="JERSEYMINDS Home"
              className="inline-flex items-center rounded-xl bg-white px-3.5 py-2 shadow-sm"
            >
              <img
                src="/images/logo%20(1).svg?v=2"
                alt="JERSEYMINDS — Custom Sports & Corporate Jerseys"
                width={981}
                height={683}
                className="h-12 w-auto object-contain"
              />
            </Link>
            <div className="mt-16">
              <ShieldCheck className="h-10 w-10 text-primary" />
              <h2 className="mt-5 font-display text-4xl font-extrabold leading-tight">
                Store management,
                <br />
                all in one place.
              </h2>
              <p className="mt-4 max-w-sm text-sm leading-6 text-white/65">
                Manage your catalog, orders, customers and custom teamwear requests.
              </p>
            </div>
          </div>
          <p className="text-xs text-white/45">JERSEYMINDS store administration</p>
        </aside>

        <form onSubmit={handleSubmit} className="space-y-6 p-7 sm:p-10">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-primary md:hidden"
          >
            <ArrowLeft className="h-4 w-4" /> Back to store
          </Link>
          <div className="md:hidden">
            <img
              src="/images/logo%20(1).svg?v=2"
              alt="JERSEYMINDS"
              width={981}
              height={683}
              className="h-11 w-auto object-contain"
            />
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">
              Admin portal
            </p>
            <h1 className="mt-2 font-display text-4xl font-extrabold">Welcome back</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Sign in to manage your JERSEYMINDS store.
            </p>
          </div>
          <div className="rounded-lg border border-primary/20 bg-primary/5 p-4 text-sm">
            <p className="font-semibold">Administrator access</p>
            <p className="mt-2 text-muted-foreground">
              Sign in with the administrator credentials configured for this store.
            </p>
          </div>
          <label className="label-text block">
            Username
            <input
              name="username"
              value={username}
              onChange={(event) => {
                setUsername(event.target.value);
                setError("");
              }}
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              required
              className="field mt-2 h-11"
              placeholder="Enter your username"
            />
          </label>
          <label className="label-text block">
            Password
            <span className="relative mt-2 block">
              <input
                name="password"
                value={password}
                onChange={(event) => {
                  setPassword(event.target.value);
                  setError("");
                }}
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                required
                className="field h-11 pr-12"
                placeholder="Enter your password"
              />
              <button
                type="button"
                aria-label={showPassword ? "Hide password" : "Show password"}
                onClick={() => setShowPassword((visible) => !visible)}
                className="absolute inset-y-0 right-0 grid w-11 place-items-center text-muted-foreground hover:text-foreground"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </span>
          </label>
          {error && (
            <p
              role="alert"
              className="rounded-md border border-destructive/20 bg-destructive/5 px-3 py-2 text-sm font-medium text-destructive"
            >
              {error}
            </p>
          )}
          <Button className="h-11 w-full normal-case">
            <LockKeyhole className="h-4 w-4" /> Sign in to admin
          </Button>
          <Link
            href="/"
            className="block text-center text-sm text-muted-foreground hover:text-primary"
          >
            Return to storefront
          </Link>
        </form>
      </div>
    </main>
  );
}
