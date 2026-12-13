import type { Metadata } from 'next'
import { AuthPages } from '@/components/auth/auth-forms'

export const metadata: Metadata = { title: 'Sign in' }

export default function LoginPage() {
  return <AuthPages type="login" />
}
