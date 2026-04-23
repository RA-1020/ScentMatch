import { AppNav } from '@/components/layout/nav'

export default function MarketingLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <AppNav />
      <div>{children}</div>
    </>
  )
}
