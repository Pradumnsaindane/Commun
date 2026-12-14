import { AuthPages } from '@/components/auth/auth-forms'

export const metadata = {
  title: 'Create an account — Commun',
  description: 'Create a secure Commun developer account and join the community.',
}

export default function RegisterPage() {
  return <AuthPages type="register" />
}
