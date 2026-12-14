import { AuthPages } from '@/components/auth/auth-forms'

export const metadata = {
  title: 'Log in — Commun',
  description: 'Log in to your Commun developer account.',
}

export default function LoginPage() {
  return <AuthPages type="login" />
}
