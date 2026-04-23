export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return <h1>Dupes for {id}</h1>
}
