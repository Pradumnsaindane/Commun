import { CommunDashboardShowcase } from '@/components/marketing/commun-dashboard-showcase'
import { AboutSection } from '@/components/marketing/about-section'
import { CommunCapabilities } from '@/components/marketing/commun-capabilities'
import { CommunPricing04 } from '@/components/marketing/commun-pricing-04'
import { CommunityPrinciples } from '@/components/marketing/community-principles'
import { CommunityStories } from '@/components/marketing/community-stories'
import { DeveloperNetwork } from '@/components/marketing/developer-network'
import { EcosystemLogoMarquee } from '@/components/marketing/ecosystem-logo-marquee'
import { FeaturedDevelopers } from '@/components/marketing/featured-developers'
import { FinalCta } from '@/components/marketing/final-cta'
import { HeroExperience } from '@/components/marketing/hero-experience'
import { LandingFaq } from '@/components/marketing/landing-faq'
import { ScrollReveal } from '@/components/marketing/scroll-reveal'
import { LandingFooter } from '@/components/social/landing/landing-footer'
import { LandingHeader } from '@/components/social/landing/landing-header'
import {
  ArticlePreview,
  FeedPreview,
  HeroPreview,
} from '@/components/social/landing/landing-previews'
import { Feature2 } from '@/components/ui/feature-2'
import { getLandingProfiles } from '@/lib/landing-profiles'

const shell = 'mx-auto w-full max-w-6xl px-5 sm:px-8'
const eyebrow = 'font-mono text-[10px] uppercase tracking-[0.18em] text-accent'
const heading = 'text-3xl font-semibold tracking-[-0.035em] text-foreground sm:text-4xl lg:text-5xl'

export async function SocialLandingPage() {
  const { profiles, source } = await getLandingProfiles(3)

  return (
    <div className="min-h-screen bg-background text-foreground">
      <noscript>
        <style>{`.commun-reveal{opacity:1!important;transform:none!important}`}</style>
      </noscript>

      <LandingHeader />

      <main id="top" className="site-enter">
        <HeroExperience />

        <div
          id="ecosystem"
          className="scroll-mt-24 border-b border-border-subtle bg-surface-hover/50 py-14 sm:py-16"
        >
          <div className={shell}>
            <EcosystemLogoMarquee />
          </div>
          <p className="mt-5 text-center font-mono text-[10px] uppercase tracking-[0.16em] text-muted">
            Marks are ecosystem references only — no OAuth, API sync, or live integrations are implied
          </p>
        </div>

        <DeveloperNetwork profiles={profiles} source={source} />

        <AboutSection />

        <CommunCapabilities />

        <section
          id="workspace-preview"
          className="scroll-mt-24 border-y border-border-subtle bg-surface py-20 sm:py-24"
          aria-labelledby="workspace-preview-title"
        >
          <div className={shell}>
            <ScrollReveal>
              <div className="mx-auto max-w-2xl text-center">
                <p className={eyebrow}>The workspace</p>
                <h2 id="workspace-preview-title" className={`mt-3 ${heading}`}>
                  A calm surface for active technical work.
                </h2>
                <p className="mx-auto mt-4 max-w-2xl text-sm leading-7 text-muted sm:text-base">
                  The preview below is illustrative. It shows the shape of the product without
                  presenting example posts or people as live community data.
                </p>
              </div>
            </ScrollReveal>

            <ScrollReveal delay={80}>
              <div className="mx-auto mt-12 max-w-5xl">
                <CommunDashboardShowcase />
              </div>
            </ScrollReveal>
          </div>
        </section>

        <Feature2
          id="features"
          eyebrow="Product tour"
          title="Built around how developers actually work."
          description="A focused feed, a clean writing surface, and profiles that show the work behind the name. Every preview is sample content."
          interval={6000}
          features={[
            {
              title: 'A feed that stays readable',
              description:
                'Follow people and topics, then read the context around a post instead of a stream of detached updates.',
              content: <FeedPreview />,
            },
            {
              title: 'Writing with room to think',
              description:
                'Publish technical work with code, structure, and a reading experience designed for careful attention.',
              content: <ArticlePreview />,
            },
            {
              title: 'Profiles that show the work',
              description:
                'Put skills, writing, and projects beside the person behind them, without turning a profile into a resume template.',
              content: <HeroPreview />,
            },
          ]}
        />

        <CommunityStories />

        <div
          id="pricing"
          className="scroll-mt-24 border-y border-border-subtle bg-surface-hover/40"
        >
          <ScrollReveal>
            <CommunPricing04 />
          </ScrollReveal>
        </div>

        <FeaturedDevelopers profiles={profiles} source={source} />

        <CommunityPrinciples />

        <LandingFaq />

        <FinalCta />
      </main>

      <LandingFooter />
    </div>
  )
}
