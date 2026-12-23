// Placeholder blocks shown only on the very first load.
function Block({ className }) {
  return <div className={`rounded-xl bg-raised motion-safe:animate-pulse ${className}`} />
}

export default function PageSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading">
      <Block className="h-4 w-36" />
      <Block className="mt-3 h-9 w-64" />
      <div className="mt-10 grid grid-cols-4 gap-x-4 gap-y-6 sm:grid-cols-6">
        {Array.from({ length: 12 }, (_, i) => <Block key={i} className="h-24" />)}
      </div>
    </div>
  )
}
