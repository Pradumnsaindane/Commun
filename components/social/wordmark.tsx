import Image from 'next/image'

type WordmarkProps = {
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

const sizeClasses = {
  sm: { text: 'text-[15px]', mark: 'size-[18px]', width: 18 },
  md: { text: 'text-[17px]', mark: 'size-[22px]', width: 22 },
  lg: { text: 'text-xl', mark: 'size-[28px]', width: 28 },
} as const

/** The Commun.dev wordmark. Wrap it in a link when it should navigate. */
export function Wordmark({ size = 'md', className = '' }: WordmarkProps) {
  return (
    <span
      className={`inline-flex items-center gap-2 whitespace-nowrap font-mono font-semibold tracking-[-0.01em] text-foreground ${sizeClasses[size].text} ${className}`}
    >
      <Image src="/images/commun-symbol.png" alt="" aria-hidden="true" width={sizeClasses[size].width} height={sizeClasses[size].width} className={`shrink-0 object-contain ${sizeClasses[size].mark}`} />
      <span>commun<span className="text-accent">.</span>dev</span>
    </span>
  )
}
