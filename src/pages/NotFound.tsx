import { ButtonLink } from '../components/ui/ButtonLink.tsx'

export function NotFoundPage() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col items-start gap-4 px-4 py-6">
      <h1 className="text-2xl font-medium tracking-tight">Page not found</h1>
      <p className="text-muted">That address is not part of Object Detective.</p>
      <ButtonLink to="/">Back to Dashboard</ButtonLink>
    </main>
  )
}
