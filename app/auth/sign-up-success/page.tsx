import { ArrowLeft, MailCheck } from "lucide-react"
import Link from "next/link"

export default function SignUpSuccessPage() {
  return (
    <>
      <MailCheck className="mb-5 size-10 text-pine" aria-hidden />
      <h1 className="page-title">Check your email</h1>
      <p className="mt-3 text-subtle">Open the confirmation link we sent you to activate your account.</p>
      <Link href="/auth/login" className="action action-primary mt-8">
        <ArrowLeft aria-hidden /> Back to sign in
      </Link>
    </>
  )
}
