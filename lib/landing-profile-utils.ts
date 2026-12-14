export type LandingProfile = {
  id: string
  name: string
  handle: string
  bio: string
  interests: string[]
  href: string
  linkLabel: string
  isDemo: boolean
}

export type LandingProfilesResult = {
  profiles: LandingProfile[]
  source: 'live' | 'demo'
}

export const demoLandingProfiles: LandingProfile[] = [
  {
    id: 'demo-example-developer',
    name: 'Example Developer',
    handle: '@example-dev',
    bio: 'A sample profile showing how skills, writing, and conversations sit together.',
    interests: ['TypeScript', 'Systems', 'Open source'],
    href: '/create-profile',
    linkLabel: 'Create your profile',
    isDemo: true,
  },
  {
    id: 'demo-sample-engineer',
    name: 'Sample Engineer',
    handle: '@sample-engineer',
    bio: 'Illustrative engineer profile with technical interests and recent activity.',
    interests: ['Go', 'Infrastructure', 'Observability'],
    href: '/create-profile',
    linkLabel: 'Create your profile',
    isDemo: true,
  },
  {
    id: 'demo-contributor',
    name: 'Demo Contributor',
    handle: '@demo-contributor',
    bio: 'Demonstration profile for the community discovery experience.',
    interests: ['React', 'Accessibility', 'Design systems'],
    href: '/create-profile',
    linkLabel: 'Create your profile',
    isDemo: true,
  },
]

export function profileInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('')
}
