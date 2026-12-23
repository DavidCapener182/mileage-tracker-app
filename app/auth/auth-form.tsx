"use client"

import { useState, type FormEvent } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ArrowRight, Eye, EyeOff, Loader2, LockKeyhole, Mail } from "lucide-react"
import { createClient } from "@/lib/supabase/client"

function PasswordField({ confirm = false, signUp = false }: { confirm?: boolean; signUp?: boolean }) {
  const [visible, setVisible] = useState(false)
  const id = confirm ? "confirm-password" : "password"
  return (
    <div className="field gap-2 text-sm">
      <label htmlFor={id}>{confirm ? "Confirm password" : "Password"}</label>
      <div className="relative">
        <LockKeyhole aria-hidden className="absolute top-1/2 left-4 size-[18px] -translate-y-1/2 text-subtle" />
        <input
          className="control h-[50px] px-11 md:text-[15px]"
          type={visible ? "text" : "password"}
          name={id}
          id={id}
          required
          autoComplete={signUp ? "new-password" : "current-password"}
          placeholder={confirm ? "Repeat your password" : signUp ? "Create a password" : "Enter your password"}
        />
        <button
          type="button"
          className="icon-btn absolute top-1/2 right-1 -translate-y-1/2"
          onClick={() => setVisible(!visible)}
          aria-label={`${visible ? "Hide" : "Show"} ${confirm ? "confirmation " : ""}password`}
        >
          {visible ? <EyeOff /> : <Eye />}
        </button>
      </div>
    </div>
  )
}

export function AuthForm({ signUp = false }: { signUp?: boolean }) {
  const [error, setError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const router = useRouter()

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    const email = String(fields.get("email")).trim()
    const password = String(fields.get("password"))
    if (signUp && password !== fields.get("confirm-password")) {
      setError("Passwords do not match")
      return
    }

    setError(null)
    setIsLoading(true)
    try {
      const supabase = createClient()
      if (signUp) {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo:
              process.env.NEXT_PUBLIC_DEV_SUPABASE_REDIRECT_URL || `${window.location.origin}/tracker`,
          },
        })
        if (error) throw error
        router.push("/auth/sign-up-success")
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password })
        if (error) throw error
        router.push("/tracker")
        router.refresh()
      }
    } catch (error) {
      setError(error instanceof Error ? error.message : "We couldn't connect. Please try again.")
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <>
      <h1 className="page-title sm:text-[2.5rem]">{signUp ? "Create account" : "Welcome back"}</h1>
      <p className="mt-2 text-[15px] text-subtle sm:text-base">
        {signUp ? "Start tracking your business mileage." : "Sign in to manage your trips and mileage claims."}
      </p>
      <form onSubmit={handleSubmit} className="mt-7 space-y-5 sm:mt-9">
        <div className="field gap-2 text-sm">
          <label htmlFor="email">Email address</label>
          <div className="relative">
            <Mail aria-hidden className="absolute top-1/2 left-4 size-[18px] -translate-y-1/2 text-subtle" />
            <input
              className="control h-[50px] pl-11 md:text-[15px]"
              name="email"
              id="email"
              type="email"
              placeholder="you@example.com"
              autoComplete="email"
              required
            />
          </div>
        </div>
        <PasswordField signUp={signUp} />
        {signUp && <PasswordField confirm signUp />}
        {error && (
          <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-800">
            {error}
          </p>
        )}
        <button
          type="submit"
          className="action action-primary mt-1 h-[50px] w-full text-[15px]"
          disabled={isLoading}
        >
          {isLoading ? (
            <>
              <Loader2 className="animate-spin" />
              {signUp ? "Creating account…" : "Signing in…"}
            </>
          ) : (
            <>
              {signUp ? "Sign up" : "Sign in"} <ArrowRight aria-hidden />
            </>
          )}
        </button>
      </form>
      <p className="mt-7 text-center text-sm text-subtle">
        {signUp ? "Already have an account? " : "Don’t have an account? "}
        <Link
          href={signUp ? "/auth/login" : "/auth/sign-up"}
          className="font-bold text-pine underline-offset-4 hover:underline"
        >
          {signUp ? "Sign in" : "Sign up"}
        </Link>
      </p>
    </>
  )
}
