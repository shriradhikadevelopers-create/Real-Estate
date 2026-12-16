/**
 * ProjectOverviewVideo
 *
 * Static editorial cover presentation for the Project Overview tab:
 * - Renders only the static poster/cover image (or fallback backdrop if none exists).
 * - Never mounts a <video> element, never attaches a video URL, and renders no Play button.
 * - All project video playback happens exclusively through the dedicated 03 Video tab.
 */
export default function ProjectOverviewVideo({
  poster,
  alt = 'Project Overview',
  className = '',
}) {
  if (poster) {
    return (
      <img
        src={poster}
        alt={alt}
        className={`project-image project-active-media w-full h-full object-cover origin-center will-change-transform ${className}`}
      />
    )
  }

  return (
    <div
      className={`project-image w-full h-full flex items-center justify-center bg-black/90 text-ivory/70 ${className}`}
      aria-label={alt}
    >
      <p className="eyebrow text-ivory/60">{alt}</p>
    </div>
  )
}
