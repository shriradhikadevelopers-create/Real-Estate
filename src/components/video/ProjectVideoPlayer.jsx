import { useState, useRef, useEffect, useCallback } from 'react'
import { useTranslation } from '../../hooks/useTranslation'
import {
  getAudioEnabled,
  setAudioEnabled,
  VIDEO_PLAY_EVENT,
  broadcastVideoPlay,
  releaseVideoElement,
} from '../../utils/videoResolver'

/**
 * ProjectVideoPlayer
 *
 * Strict click-to-load player for the Project Video ("film") tab:
 * - Renders only the poster preview and Play button until the visitor clicks Play.
 * - Opening the Video tab or switching films never attaches src or triggers network requests.
 * - Cleans up playback, removes src, and calls load() on close, tab switch,
 *   project deactivation, scroll-away, film change, or unmount.
 */
export default function ProjectVideoPlayer({
  src,
  poster = null,
  title = '',
  isActiveTab = false,
  className = '',
}) {
  const { t } = useTranslation()
  const videoRef = useRef(null)
  const activeVideoNodeRef = useRef(null)
  const containerRef = useRef(null)
  const hideControlsTimerRef = useRef(null)
  const wasActiveTabRef = useRef(isActiveTab)
  const wasIntersectingRef = useRef(false)

  const [hasRequestedPlay, setHasRequestedPlay] = useState(false)
  const [isPlaying, setIsPlaying] = useState(false)
  const [showControls, setShowControls] = useState(true)
  const [hasError, setHasError] = useState(false)

  const scheduleHideControls = useCallback(() => {
    if (hideControlsTimerRef.current) {
      clearTimeout(hideControlsTimerRef.current)
    }
    const video = videoRef.current
    if (video && !video.paused) {
      hideControlsTimerRef.current = setTimeout(() => {
        setShowControls(false)
      }, 3000)
    }
  }, [])

  const stopAndRelease = useCallback(() => {
    if (hideControlsTimerRef.current) {
      clearTimeout(hideControlsTimerRef.current)
      hideControlsTimerRef.current = null
    }
    releaseVideoElement(videoRef.current)
    wasIntersectingRef.current = false
    setHasRequestedPlay(false)
    setIsPlaying(false)
    setShowControls(true)
  }, [])

  // Reset and release when film src changes (requires fresh explicit Play click)
  useEffect(() => {
    setHasError(false)
    return () => {
      releaseVideoElement(videoRef.current || activeVideoNodeRef.current)
      activeVideoNodeRef.current = null
      wasIntersectingRef.current = false
      setHasRequestedPlay(false)
      setIsPlaying(false)
    }
  }, [src])

  // Start playback only after visitor explicitly clicks Play
  useEffect(() => {
    if (!hasRequestedPlay || !src || hasError) return
    let cancelled = false
    const video = videoRef.current
    if (!video) return

    const wantsSound = getAudioEnabled()
    video.muted = !wantsSound
    video.volume = 1

    broadcastVideoPlay(video)

    const playPromise = video.play()
    if (playPromise !== undefined) {
      playPromise
        .then(() => {
          if (cancelled) return
          setIsPlaying(true)
          scheduleHideControls()
        })
        .catch((err) => {
          if (cancelled) return
          if (err.name === 'NotAllowedError') {
            video.muted = true
            const retryPromise = video.play()
            if (retryPromise !== undefined) {
              retryPromise
                .then(() => {
                  if (cancelled) return
                  setIsPlaying(true)
                  scheduleHideControls()
                })
                .catch(() => {
                  if (cancelled) return
                  setIsPlaying(false)
                  setShowControls(true)
                })
            } else {
              setIsPlaying(true)
              scheduleHideControls()
            }
          } else if (err.name !== 'AbortError') {
            setIsPlaying(false)
            setShowControls(true)
          }
        })
    }

    return () => {
      cancelled = true
    }
  }, [hasRequestedPlay, src, hasError, scheduleHideControls])

  // Release video when project/tab transitions from active -> inactive
  useEffect(() => {
    const deactivated = wasActiveTabRef.current && !isActiveTab
    wasActiveTabRef.current = isActiveTab

    if (hasRequestedPlay && deactivated) {
      stopAndRelease()
    }
  }, [isActiveTab, hasRequestedPlay, stopAndRelease])

  // Release video when scrolled out of viewport while playing
  useEffect(() => {
    if (!hasRequestedPlay) return
    const el = containerRef.current
    if (!el || typeof IntersectionObserver === 'undefined') return

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          wasIntersectingRef.current = true
        } else if (wasIntersectingRef.current) {
          stopAndRelease()
        }
      },
      { threshold: 0.1 }
    )

    observer.observe(el)
    return () => observer.disconnect()
  }, [hasRequestedPlay, stopAndRelease])

  // Release if another video starts playing
  useEffect(() => {
    if (!hasRequestedPlay) return
    const handleOtherVideoPlay = (event) => {
      if (event.detail?.activeVideoEl && event.detail.activeVideoEl !== videoRef.current) {
        stopAndRelease()
      }
    }
    window.addEventListener(VIDEO_PLAY_EVENT, handleOtherVideoPlay)
    return () => window.removeEventListener(VIDEO_PLAY_EVENT, handleOtherVideoPlay)
  }, [hasRequestedPlay, stopAndRelease])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (hideControlsTimerRef.current) {
        clearTimeout(hideControlsTimerRef.current)
      }
      releaseVideoElement(videoRef.current || activeVideoNodeRef.current)
      activeVideoNodeRef.current = null
    }
  }, [])

  const handlePointerEnter = useCallback(() => {
    if (!hasRequestedPlay) return
    setShowControls(true)
    scheduleHideControls()
  }, [hasRequestedPlay, scheduleHideControls])

  const handlePointerMove = useCallback(() => {
    if (!hasRequestedPlay) return
    setShowControls(true)
    scheduleHideControls()
  }, [hasRequestedPlay, scheduleHideControls])

  const handlePointerLeave = useCallback(() => {
    if (hideControlsTimerRef.current) {
      clearTimeout(hideControlsTimerRef.current)
    }
    const video = videoRef.current
    if (video && !video.paused) {
      setShowControls(false)
    }
  }, [])

  const handleInteraction = useCallback(() => {
    if (!hasRequestedPlay) return
    setShowControls(true)
    scheduleHideControls()
  }, [hasRequestedPlay, scheduleHideControls])

  const handleVolumeChange = useCallback((e) => {
    const v = e.currentTarget
    if (!v.muted && v.volume > 0) {
      setAudioEnabled(true)
    } else if (v.muted) {
      setAudioEnabled(false)
    }
  }, [])

  const handleExplicitPlay = useCallback((e) => {
    e.stopPropagation()
    if (!src) return
    setHasError(false)
    setShowControls(true)
    setHasRequestedPlay(true)
  }, [src])

  return (
    <div
      ref={containerRef}
      onPointerEnter={handlePointerEnter}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onClick={handleInteraction}
      onTouchStart={handleInteraction}
      className={`project-video-container relative w-full h-full bg-transparent overflow-hidden select-none border-0 outline-none ${className}`}
    >
      {hasError ? (
        <div className="relative w-full h-full overflow-hidden flex items-center justify-center bg-black/90 text-ivory select-none">
          {poster && (
            <img
              src={poster}
              alt={title || 'Project Film'}
              className="absolute inset-0 w-full h-full object-cover filter brightness-[0.35] grayscale"
            />
          )}
          <div className="relative z-10 p-6 max-w-md text-center flex flex-col items-center">
            <span className="w-1.5 h-1.5 rounded-full bg-accent mb-3 animate-pulse" aria-hidden="true" />
            <p className="font-display text-lg sm:text-xl text-ivory font-medium tracking-tight mb-2">
              {title || 'Project Film'}
            </p>
            <p className="font-body text-xs text-ivory/70 tracking-wide leading-relaxed mb-1">
              {t('projects.videoUnavailable') || 'Video currently unavailable in browser format'}
            </p>
            <p className="font-mono text-[10px] text-ivory/45 uppercase tracking-widest mt-1">
              Format: HEVC / H.265 (Awaiting Web Encoding)
            </p>
          </div>
        </div>
      ) : !hasRequestedPlay ? (
        <div className="relative w-full h-full overflow-hidden flex items-center justify-center bg-[#131312] text-ivory select-none">
          {poster && (
            <img
              src={poster}
              alt={title || 'Project Film'}
              className="absolute inset-0 w-full h-full object-cover filter brightness-[0.62]"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/15 to-black/20 pointer-events-none" aria-hidden="true" />
          <button
            type="button"
            onClick={handleExplicitPlay}
            aria-label={`Play ${title || 'project film'}`}
            className="relative z-20 w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-black/65 hover:bg-black/85 text-ivory flex items-center justify-center transition-all duration-300 hover:scale-105 active:scale-95 shadow-2xl cursor-pointer border border-ivory/25 backdrop-blur-sm"
          >
            <svg className="w-7 h-7 sm:w-8 sm:h-8 translate-x-0.5 fill-current" viewBox="0 0 24 24">
              <path d="M8 5v14l11-7z" />
            </svg>
          </button>
        </div>
      ) : (
        <video
          ref={(node) => {
            videoRef.current = node
            if (node) activeVideoNodeRef.current = node
          }}
          src={src}
          poster={poster || undefined}
          playsInline
          preload="metadata"
          controls={showControls}
          controlsList="nodownload"
          onVolumeChange={handleVolumeChange}
          onPlay={() => {
            broadcastVideoPlay(videoRef.current)
            setIsPlaying(true)
            scheduleHideControls()
          }}
          onPause={() => {
            setIsPlaying(false)
            setShowControls(true)
          }}
          onError={() => {
            releaseVideoElement(videoRef.current)
            setHasError(true)
            setHasRequestedPlay(false)
            setIsPlaying(false)
          }}
          className="w-full h-full object-contain bg-transparent border-0 outline-none rounded-none"
        />
      )}
    </div>
  )
}
