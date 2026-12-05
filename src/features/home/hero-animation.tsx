"use client";
import Image from "next/image";
import { Pause, Play } from "lucide-react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

const motionQuery = "(prefers-reduced-motion: reduce)";
function subscribeMotion(notify: () => void) {
  const media = window.matchMedia(motionQuery);
  media.addEventListener("change", notify);
  return () => media.removeEventListener("change", notify);
}

/** The poster is present from SSR, reserves space and remains beneath the video. */
export function HeroAnimation() {
  const reduced = useSyncExternalStore(
    subscribeMotion,
    () => window.matchMedia(motionQuery).matches,
    () => true,
  );
  return (
    <div className="hero-motion-media">
      <Image
        src="/images/ruang-hero-poster.webp"
        alt="Illustration of a Malaysian caregiver sitting with her elderly mother"
        fill
        sizes="(min-width:768px) 50vw, 100vw"
        priority
      />
      {!reduced && <LoopingHeroVideo />}
    </div>
  );
}

function LoopingHeroVideo() {
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [userPaused, setUserPaused] = useState(false);
  const [hasFrame, setHasFrame] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const video = ref.current;
    if (!video || failed) return;
    let visible = false,
      disposed = false;
    video.muted = true;
    video.defaultMuted = true;
    video.volume = 0;
    const sync = () => {
      if (disposed) return;
      if (!visible || document.hidden || userPaused) video.pause();
      else
        void video.play().catch(() => {
          // Safari low-power/data policies can reject autoplay. Keep the poster
          // and allow the accessible play button to retry in a user gesture.
          if (!disposed && video.paused) setHasFrame(false);
        });
    };
    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting && entry.intersectionRatio > 0;
        sync();
      },
      { threshold: [0, 0.01] },
    );
    observer.observe(video);
    document.addEventListener("visibilitychange", sync);
    return () => {
      disposed = true;
      observer.disconnect();
      document.removeEventListener("visibilitychange", sync);
      video.pause();
    };
  }, [failed, userPaused]);

  if (failed) return null;
  const label = playing ? "Pause hero animation" : "Play hero animation";
  return (
    <>
      <video
        ref={ref}
        className={`hero-motion-video ${hasFrame ? "has-frame" : ""}`}
        src="/videos/ruang-hero.mp4"
        poster="/images/ruang-hero-poster.webp"
        autoPlay
        loop
        muted
        playsInline
        preload="metadata"
        controls={false}
        disablePictureInPicture
        disableRemotePlayback
        controlsList="nodownload nofullscreen noremoteplayback"
        aria-hidden="true"
        tabIndex={-1}
        onLoadedData={() => setHasFrame(true)}
        onPlaying={() => {
          setPlaying(true);
          setHasFrame(true);
        }}
        onPause={() => setPlaying(false)}
        onError={() => setFailed(true)}
        onVolumeChange={(event) => {
          const video = event.currentTarget;
          if (!video.muted) video.muted = true;
          if (video.volume !== 0) video.volume = 0;
        }}
      />
      <button
        type="button"
        className="hero-media-toggle"
        aria-label={label}
        title={label}
        onClick={() => {
          const video = ref.current;
          if (!video) return;
          if (!video.paused) {
            setUserPaused(true);
            video.pause();
          } else {
            setUserPaused(false);
            video.muted = true;
            void video.play().catch(() => setHasFrame(false));
          }
        }}
      >
        {playing ? (
          <Pause size={19} strokeWidth={1.8} aria-hidden />
        ) : (
          <Play size={19} strokeWidth={1.8} aria-hidden />
        )}
      </button>
    </>
  );
}
