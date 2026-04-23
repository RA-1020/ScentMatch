import Image from 'next/image'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { Archive, Heart, Layers, TestTube } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/features/empty-state'
import {
  ProfileFragranceCard,
  type ProfileCardItem,
} from '@/components/features/profile-fragrance-card'
import { ProfileSortControl, type SortKey } from '@/components/features/profile-sort-control'
import { SubmissionRow } from '@/components/features/submission-row'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { createClient } from '@/lib/supabase/server'

type TabKey = 'owned' | 'wishlist' | 'tried' | 'submissions'
type CollectionTab = Exclude<TabKey, 'submissions'>

const TABS: { key: TabKey; label: string }[] = [
  { key: 'owned', label: 'Owned' },
  { key: 'wishlist', label: 'Wishlist' },
  { key: 'tried', label: 'Tried' },
  { key: 'submissions', label: 'Submissions' },
]

const VALID_SORTS: SortKey[] = ['date', 'name', 'brand', 'rating']

function parseTab(v: unknown): TabKey {
  return v === 'wishlist' || v === 'tried' || v === 'submissions' ? v : 'owned'
}

function parseSort(v: unknown): SortKey {
  return typeof v === 'string' && (VALID_SORTS as string[]).includes(v)
    ? (v as SortKey)
    : 'date'
}

function resolveName(
  username: string | null | undefined,
  email: string | null | undefined
): string {
  if (username && username.trim()) return username
  if (email) return email.split('@')[0]
  return 'User'
}

function initial(name: string): string {
  const c = name.trim().charAt(0)
  return c ? c.toUpperCase() : '?'
}

type RawFragrance = {
  id: string
  name: string
  concentration: string | null
  year_released: number | null
  avg_rating: number | null
  image_url: string | null
  brand: { id: string; name: string } | { id: string; name: string }[] | null
  fragrance_accords:
    | {
        strength: number | null
        accord:
          | { id: string; name: string; color_hex: string | null }
          | { id: string; name: string; color_hex: string | null }[]
          | null
      }[]
    | null
}

type RawCollectionRow = {
  id: string
  type: CollectionTab
  created_at: string
  fragrance: RawFragrance | RawFragrance[] | null
}

type RawSubmissionFrag = {
  id: string
  name: string
  brand: { name: string } | { name: string }[] | null
}

type RawSubmission = {
  id: string
  community_score: number | null
  vote_count: number
  status: 'pending' | 'approved' | 'rejected'
  created_at: string
  original: RawSubmissionFrag | RawSubmissionFrag[] | null
  dupe: RawSubmissionFrag | RawSubmissionFrag[] | null
}

export type SubmissionItem = {
  id: string
  community_score: number | null
  vote_count: number
  status: 'pending' | 'approved' | 'rejected'
  original: { id: string; name: string; brand_name: string | null }
  dupe: { id: string; name: string; brand_name: string | null }
}

function pickOne<T>(v: T | T[] | null | undefined): T | null {
  if (v == null) return null
  return Array.isArray(v) ? (v[0] ?? null) : v
}

function normalizeRow(row: RawCollectionRow): ProfileCardItem | null {
  const frag = pickOne(row.fragrance)
  if (!frag) return null
  const accords = (frag.fragrance_accords ?? [])
    .map((fa) => ({
      accord: pickOne(fa.accord),
      strength: fa.strength ?? 0,
    }))
    .filter(
      (fa): fa is { accord: { id: string; name: string; color_hex: string | null }; strength: number } =>
        fa.accord != null
    )
    .sort((a, b) => b.strength - a.strength)
    .map((fa) => fa.accord)

  return {
    id: row.id,
    created_at: row.created_at,
    fragrance: {
      id: frag.id,
      name: frag.name,
      concentration: frag.concentration,
      year_released: frag.year_released,
      avg_rating: frag.avg_rating,
      image_url: frag.image_url,
      brand: pickOne(frag.brand),
      accords,
    },
  }
}

function normalizeSubmission(row: RawSubmission): SubmissionItem | null {
  const orig = pickOne(row.original)
  const dupe = pickOne(row.dupe)
  if (!orig || !dupe) return null
  return {
    id: row.id,
    community_score: row.community_score,
    vote_count: row.vote_count,
    status: row.status,
    original: { id: orig.id, name: orig.name, brand_name: pickOne(orig.brand)?.name ?? null },
    dupe: { id: dupe.id, name: dupe.name, brand_name: pickOne(dupe.brand)?.name ?? null },
  }
}

function sortItems(items: ProfileCardItem[], sort: SortKey): ProfileCardItem[] {
  const out = [...items]
  switch (sort) {
    case 'name':
      out.sort((a, b) => a.fragrance.name.localeCompare(b.fragrance.name))
      break
    case 'brand':
      out.sort((a, b) =>
        (a.fragrance.brand?.name ?? '').localeCompare(b.fragrance.brand?.name ?? '')
      )
      break
    case 'rating':
      out.sort(
        (a, b) => (b.fragrance.avg_rating ?? -1) - (a.fragrance.avg_rating ?? -1)
      )
      break
    case 'date':
    default:
      out.sort(
        (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      )
  }
  return out
}

const EMPTY_STATES: Record<
  CollectionTab,
  { icon: typeof Archive; heading: string; body: string; ctaText: string; ctaHref: string }
> = {
  owned: {
    icon: Archive,
    heading: 'Your shelf is empty',
    body: 'Start adding fragrances you own to build your collection.',
    ctaText: 'Discover Fragrances →',
    ctaHref: '/search',
  },
  wishlist: {
    icon: Heart,
    heading: 'Nothing on your wishlist yet',
    body: "Save fragrances you're dreaming about.",
    ctaText: 'Browse Fragrances →',
    ctaHref: '/search',
  },
  tried: {
    icon: TestTube,
    heading: 'No tried fragrances logged',
    body: "Mark fragrances you've sampled or tested.",
    ctaText: 'Find Something to Try →',
    ctaHref: '/search',
  },
}

export default async function ProfilePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const sp = await searchParams
  const tab = parseTab(typeof sp.tab === 'string' ? sp.tab : undefined)
  const sort = parseSort(typeof sp.sort === 'string' ? sp.sort : undefined)

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/login?next=/profile')

  const collectionTab: CollectionTab | null =
    tab === 'submissions' ? null : (tab as CollectionTab)

  const [
    profileRes,
    ownedRes,
    wishlistRes,
    triedRes,
    submissionsRes,
    votesRes,
    itemsRes,
    submissionsItemsRes,
  ] = await Promise.all([
    supabase.from('profiles').select('username, avatar_url').eq('id', user.id).single(),
    supabase
      .from('user_collections')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .eq('type', 'owned'),
    supabase
      .from('user_collections')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .eq('type', 'wishlist'),
    supabase
      .from('user_collections')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .eq('type', 'tried'),
    supabase
      .from('dupe_pairs')
      .select('*', { count: 'exact', head: true })
      .eq('submitted_by', user.id),
    supabase
      .from('dupe_votes')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', user.id),
    collectionTab
      ? supabase
          .from('user_collections')
          .select(
            `
            id, type, created_at,
            fragrance:fragrances!inner(
              id, name, concentration, year_released, avg_rating, image_url,
              brand:brands(id, name),
              fragrance_accords(
                strength,
                accord:accords(id, name, color_hex)
              )
            )
          `
          )
          .eq('user_id', user.id)
          .eq('type', collectionTab)
          .order('created_at', { ascending: false })
      : Promise.resolve({ data: null }),
    tab === 'submissions'
      ? supabase
          .from('dupe_pairs')
          .select(
            `
            id, community_score, vote_count, status, created_at,
            original:fragrances!original_id(id, name, brand:brands(name)),
            dupe:fragrances!dupe_id(id, name, brand:brands(name))
          `
          )
          .eq('submitted_by', user.id)
          .order('created_at', { ascending: false })
      : Promise.resolve({ data: null }),
  ])

  const profile = profileRes.data as
    | { username: string | null; avatar_url: string | null }
    | null
  const name = resolveName(profile?.username, user.email)

  const stats: { value: number; label: string }[] = [
    { value: ownedRes.count ?? 0, label: 'Owned' },
    { value: wishlistRes.count ?? 0, label: 'Wishlist' },
    { value: submissionsRes.count ?? 0, label: 'Submissions' },
    { value: votesRes.count ?? 0, label: 'Votes' },
  ]
  void triedRes

  const rawItems = (itemsRes.data ?? []) as unknown as RawCollectionRow[] | null
  const items = rawItems
    ? sortItems(
        rawItems.map(normalizeRow).filter((r): r is ProfileCardItem => r != null),
        sort
      )
    : []

  const submissionItems: SubmissionItem[] =
    tab === 'submissions' && submissionsItemsRes.data
      ? (submissionsItemsRes.data as unknown as RawSubmission[])
          .map(normalizeSubmission)
          .filter((s): s is SubmissionItem => s != null)
      : []

  return (
    <main>
      <section className="bg-gradient-to-b from-plum-900/30 to-transparent">
        <div className="mx-auto max-w-7xl px-6 py-12 md:py-16">
          <div className="flex flex-col gap-6 md:flex-row md:items-center md:gap-8">
            <div className="relative h-24 w-24 flex-shrink-0 overflow-hidden rounded-full border border-plum-800/60 bg-plum-800">
              {profile?.avatar_url ? (
                <Image
                  src={profile.avatar_url}
                  alt={name}
                  fill
                  sizes="96px"
                  className="object-cover"
                />
              ) : (
                <span className="flex h-full w-full items-center justify-center font-display text-4xl font-bold text-gold-400">
                  {initial(name)}
                </span>
              )}
            </div>

            <div className="min-w-0 flex-1">
              <h1 className="font-display text-[40px] font-bold leading-none text-plum-50">
                {name}
              </h1>
              {user.email && (
                <p className="mt-2 font-serif text-sm italic text-plum-400">
                  {user.email}
                </p>
              )}
              <div className="mt-4">
                <Button
                  asChild
                  variant="outline"
                  size="sm"
                  className="rounded-lg border-plum-700 bg-transparent text-plum-200 hover:bg-plum-800/50 hover:text-plum-50"
                >
                  <Link href="/profile/edit">Edit Profile</Link>
                </Button>
              </div>
            </div>
          </div>

          <div className="mt-10 grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
            {stats.map((s) => (
              <div
                key={s.label}
                className="rounded-xl border border-plum-800/30 bg-plum-900/50 p-6 text-center"
              >
                <p className="font-display text-[40px] font-bold leading-none text-gold-400">
                  {s.value.toLocaleString()}
                </p>
                <p className="mt-2 font-sans text-[13px] font-semibold uppercase tracking-widest text-plum-400">
                  {s.label}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-6 pb-20">
        <Tabs defaultValue={tab} className="w-full">
          <TabsList
            variant="line"
            className="h-auto w-full justify-start gap-6 rounded-none border-b border-plum-800/50 bg-transparent px-0"
          >
            {TABS.map((t) => (
              <TabsTrigger
                key={t.key}
                value={t.key}
                asChild
                className="flex-none px-0 py-3 font-sans text-xs font-semibold uppercase tracking-widest text-plum-400 transition-colors data-active:text-plum-50 data-active:after:bg-gold-400"
              >
                <Link href={`/profile?tab=${t.key}`} scroll={false}>
                  {t.label}
                </Link>
              </TabsTrigger>
            ))}
          </TabsList>

          {(['owned', 'wishlist', 'tried'] as const).map((key) => (
            <TabsContent key={key} value={key} className="mt-8">
              {tab === key ? (
                items.length === 0 ? (
                  <EmptyState {...EMPTY_STATES[key]} />
                ) : (
                  <>
                    <div className="mb-4 flex items-center justify-end">
                      <ProfileSortControl value={sort} />
                    </div>
                    <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-5">
                      {items.map((it) => (
                        <ProfileFragranceCard key={it.id} item={it} />
                      ))}
                    </div>
                  </>
                )
              ) : (
                <p className="font-sans text-sm text-plum-400">Loading…</p>
              )}
            </TabsContent>
          ))}

          <TabsContent value="submissions" className="mt-8">
            {tab === 'submissions' ? (
              submissionItems.length === 0 ? (
                <EmptyState
                  icon={Layers}
                  heading="No submissions yet"
                  body="Found a fragrance that smells like another? Submit a match."
                  ctaText="Submit a Match →"
                  ctaHref="/search"
                />
              ) : (
                <div className="flex flex-col gap-3">
                  {submissionItems.map((s) => (
                    <SubmissionRow key={s.id} item={s} />
                  ))}
                </div>
              )
            ) : (
              <p className="font-sans text-sm text-plum-400">Loading…</p>
            )}
          </TabsContent>
        </Tabs>
      </section>
    </main>
  )
}
