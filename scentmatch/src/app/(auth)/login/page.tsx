'use client'

import { Suspense, useActionState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { login } from './actions'
import { SubmitButton } from './submit-button'

function LoginForm() {
  const [state, formAction] = useActionState(login, {})
  const searchParams = useSearchParams()
  const urlError = searchParams.get('error')
  const rawNext = searchParams.get('next')
  const next = rawNext && rawNext.startsWith('/') ? rawNext : null

  const registerHref = next ? `/register?next=${encodeURIComponent(next)}` : '/register'

  return (
    <>
    <form action={formAction} className="space-y-4">
      {next && <input type="hidden" name="next" value={next} />}
      <div className="space-y-2">
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="password">Password</Label>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
        />
      </div>

      {(state?.error || urlError) && (
        <p className="text-sm text-red-500">{state?.error ?? urlError}</p>
      )}

      <SubmitButton label="Sign in" pendingLabel="Signing in..." />
    </form>

    <p className="mt-4 text-center text-sm text-muted-foreground">
      Don&apos;t have an account?{' '}
      <Link href={registerHref} className="underline underline-offset-4">
        Sign up
      </Link>
    </p>
    </>
  )
}

export default function LoginPage() {
  return (
    <Card className="w-full max-w-sm">
      <CardHeader>
        <CardTitle>Sign in</CardTitle>
      </CardHeader>
      <CardContent>
        <Suspense fallback={null}>
          <LoginForm />
        </Suspense>
      </CardContent>
    </Card>
  )
}
