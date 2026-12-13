import type { Metadata } from 'next'
import { AuthPages } from '@/components/auth/auth-forms'

export const metadata: Metadata = { title: 'Create an account' }

export default function RegisterPage() {
  return <AuthPages type="register" />
}
