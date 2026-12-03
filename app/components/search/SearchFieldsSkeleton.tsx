export default function SearchFieldsSkeleton() {
  return (
    <>
      <p role="status">Loading device search filters…</p>
      <div aria-hidden="true" className="mt-4 flex max-w-full flex-wrap justify-center gap-2">
        <div className="w-58 max-w-full h-10 bg-gray-300 rounded motion-safe:animate-pulse"></div>
        <div className="w-44 max-w-full h-10 bg-gray-300 rounded motion-safe:animate-pulse"></div>
        <div className="w-44 max-w-full h-10 bg-gray-300 rounded motion-safe:animate-pulse"></div>
        <div className="w-20 max-w-full h-10 bg-gray-300 rounded motion-safe:animate-pulse"></div>
      </div>
    </>
  )
}
