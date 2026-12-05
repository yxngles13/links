// app/login/actions.ts
'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { cookies, headers } from 'next/headers'
import { createClient } from '@/utils/supabase/server'

export async function login(formData: FormData) {
  const cookieStore = await cookies()
  const supabase = createClient(cookieStore)

  const { error } = await supabase.auth.signInWithPassword({
    email: formData.get('email') as string,
    password: formData.get('password') as string,
  })

  if (error) {
    redirect(`/login?error=${encodeURIComponent(error.message)}`)
  }

  // Revalidates cached data across the app now that auth state changed —
  // without this, some pages could keep showing stale "not signed in"
  // content even after a successful login, depending on what's cached.
  revalidatePath('/', 'layout')
  redirect('/dashboard')
}

export async function signup(formData: FormData) {
  const cookieStore = await cookies()
  const supabase = createClient(cookieStore)

  // Without emailRedirectTo, Supabase sends the confirmation link to
  // whatever "Site URL" is set in the dashboard's Auth settings — which
  // may not even point at /auth/confirm. Setting it explicitly here means
  // the link always lands where exchangeCodeForSession() is actually
  // waiting for it, regardless of that dashboard setting.
  const origin = (await headers()).get('origin')

  const { data, error } = await supabase.auth.signUp({
    email: formData.get('email') as string,
    password: formData.get('password') as string,
    options: {
      data: {
        full_name: formData.get('full_name') as string,
      },
      emailRedirectTo: `${origin}/auth/confirm?next=/dashboard`,
    },
  })

  // Supabase allows one account per email; point repeat signups at sign in.
  if (error?.code === 'user_already_exists') {
    redirect(`/login?error=${encodeURIComponent('An account with that email already exists. Sign in with your password instead.')}`)
  }
  if (error) {
    redirect(`/login?error=${encodeURIComponent(error.message)}`)
  }

  // With "Confirm email" turned off in Supabase, signUp returns a session
  // and no email is sent (the built-in sender is capped at ~2 an hour), so
  // go straight in.
  if (data.session) {
    revalidatePath('/', 'layout')
    redirect('/dashboard')
  }

  // Confirmation is on: there's no session until they click the emailed
  // link. Send them to a "check your email" state rather than straight to
  // the dashboard, which would just bounce them back to /login.
  redirect('/login?message=Check your email to confirm your account')
}