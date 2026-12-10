// Placeholder blocks shown only on the very first load.
function Block({ className }) {
  return <div className={`rounded-md bg-raised motion-safe:animate-pulse ${className}`} />
}

export default function PageSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading" className="space-y-6">
      <Block className="h-12 w-56" />
      <div className="rounded-2xl border border-line bg-panel p-5">
        <Block className="h-20 w-36" />
        <Block className="mt-3 h-4 w-52" />
      </div>
      <div className="divide-y divide-line rounded-2xl border border-line bg-panel">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="flex items-center gap-4 px-4 py-3">
            <Block className="h-12 w-11" />
            <div className="flex-1 space-y-2"><Block className="h-4 w-40" /><Block className="h-3 w-24" /></div>
            <Block className="h-8 w-14" />
          </div>
        ))}
      </div>
    </div>
  )
}
