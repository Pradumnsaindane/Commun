import {
  LogoMarquee,
  type LogoMarqueeBrand,
} from '@/components/arc/blocks/logo-marquee/logo-marquee'
import './ecosystem-logo-marquee.css'

/**
 * Marks are bundled from Simple Icons (CC0) and remain the trademarks of their
 * respective owners. They identify tools developers may use around their work;
 * Commun.dev does not claim OAuth, API sync, or live integrations.
 */
const brands: LogoMarqueeBrand[] = [
  { name: 'GitHub', icon: '/brand-marks/github.svg' },
  { name: 'Discord', icon: '/brand-marks/discord.svg' },
  { name: 'Slack', icon: '/brand-marks/slack.svg' },
  { name: 'Notion', icon: '/brand-marks/notion.svg' },
  { name: 'Figma', icon: '/brand-marks/figma.svg' },
  { name: 'Google', icon: '/brand-marks/google.svg' },
  { name: 'Microsoft', icon: '/brand-marks/microsoft.svg' },
  { name: 'YouTube', icon: '/brand-marks/youtube.svg' },
  { name: 'LinkedIn', icon: '/brand-marks/linkedin.svg' },
  { name: 'X', icon: '/brand-marks/x.svg' },
  { name: 'Instagram', icon: '/brand-marks/instagram.svg' },
  { name: 'Facebook', icon: '/brand-marks/facebook.svg' },
]

export function EcosystemLogoMarquee() {
  return (
    <div className="commun-logo-marquee">
      <LogoMarquee
        title="The tools around every developer’s workflow."
        description="Commun.dev is a place to discuss these tools. This row is a visual ecosystem marker, not an integration list."
        brands={brands}
        tone="mono"
      />
    </div>
  )
}
