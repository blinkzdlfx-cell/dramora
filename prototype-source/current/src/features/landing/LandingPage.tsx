import React, { useEffect, useState } from 'react';
import { ArrowRight, Clapperboard, Film, Plus } from 'lucide-react';
import type { AuthSession, MainRoute } from '../../types';
import { DramoraMark } from '../../components/DramoraMark';
import { ProfileMenu } from '../auth/ProfileMenu';
import { Button } from '../../components/ui/button';

interface LandingPageProps {
  session: AuthSession;
  onNavigate: (route: MainRoute) => void;
  onStartNewProject: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  session,
  onNavigate,
  onStartNewProject,
}) => {
  const [useFallbackHero, setUseFallbackHero] = useState(false);

  useEffect(() => {
    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const conn =
      typeof navigator !== 'undefined'
        ? (navigator as Navigator & {
            connection?: { saveData?: boolean; effectiveType?: string };
          }).connection
        : undefined;
    const slowConnection =
      Boolean(conn?.saveData) ||
      conn?.effectiveType === '2g' ||
      conn?.effectiveType === 'slow-2g';

    if (reducedMotion || slowConnection) {
      setUseFallbackHero(true);
    }
  }, []);

  return (
    <div className="min-h-screen bg-[#131314] text-[#E3E3E3] flex flex-col">
      {/* Minimal Top Navigation */}
      <header className="relative z-20 flex items-center justify-between px-5 py-4 sm:px-10">
        <div className="flex items-center gap-2.5">
          <DramoraMark size={20} className="text-[#E3E3E3]" />
          <span className="font-display text-sm font-semibold tracking-tight text-[#F1F3F4]">
            DRAMORA
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onNavigate('signin')}
          >
            Sign in
          </Button>
          <ProfileMenu session={session} onNavigate={onNavigate} onSignOut={() => {}} compact />
        </div>
      </header>

      {/* Full-Width Minimal Cinematic Hero */}
      <main className="relative flex-1 flex flex-col justify-center">
        <div className="relative mx-4 sm:mx-10 overflow-hidden rounded-3xl border border-white/[0.08] bg-[#161719] min-h-[500px] sm:min-h-[560px] flex items-center">
          {/* Background Video with CSS Gradient & Poster Fallback */}
          {!useFallbackHero ? (
            <video
              autoPlay
              muted
              loop
              playsInline
              poster=""
              onError={() => setUseFallbackHero(true)}
              aria-hidden="true"
              className="absolute inset-0 h-full w-full object-cover opacity-35"
            >
              <source src="/showcase/hero.mp4" type="video/mp4" />
            </video>
          ) : null}

          <div
            aria-hidden="true"
            className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(168,199,250,0.12),transparent_55%),radial-gradient(ellipse_at_bottom_left,rgba(212,148,58,0.10),transparent_55%),linear-gradient(180deg,rgba(19,19,20,0.35)_0%,rgba(19,19,20,0.92)_100%)]"
          />

          <div className="relative z-10 mx-auto max-w-3xl px-6 py-16 sm:px-12 text-center space-y-6">
            <h1 className="font-display text-3xl sm:text-5xl font-semibold tracking-tight text-[#F1F3F4] text-balance leading-[1.1]">
              One quiet workspace for scripts, scenes, and production prompts.
            </h1>

            <p className="mx-auto max-w-xl text-sm sm:text-base text-[#C4C7C5] leading-relaxed">
              Plan shots, structure screenplays, and organize visual reference
              packs across AI Video Studio and Film Studio. Dramora prepares
              materials for external tools—never generating or overwriting your
              work without approval.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <Button size="lg" onClick={onStartNewProject}>
                <Plus className="h-4 w-4" />
                <span>New Project</span>
              </Button>
              <Button
                variant="outline"
                size="lg"
                onClick={() => onNavigate('signin')}
              >
                <span>Sign in</span>
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>

        {/* Clean Two-Studio Summary Strip */}
        <section
          aria-label="Studios"
          className="mx-auto w-full max-w-5xl px-6 py-12 grid grid-cols-1 gap-8 sm:grid-cols-2"
        >
          <div className="space-y-2 border-t border-white/[0.08] pt-5">
            <div className="flex items-center gap-2 text-sm font-medium text-[#F1F3F4]">
              <Film className="h-4 w-4 text-[#A8C7FA]" />
              <span>AI Video Studio</span>
            </div>
            <p className="text-xs text-[#9AA0A6] leading-relaxed">
              Scene and shot breakdowns, segment timing handoffs, visual
              reference cards, character sheets, and verified external platform
              notes.
            </p>
          </div>

          <div className="space-y-2 border-t border-white/[0.08] pt-5">
            <div className="flex items-center gap-2 text-sm font-medium text-[#F1F3F4]">
              <Clapperboard className="h-4 w-4 text-[#A8C7FA]" />
              <span>Film Studio</span>
            </div>
            <p className="text-xs text-[#9AA0A6] leading-relaxed">
              Structured screenplay writing with Fountain export, beat sheets,
              project bibles, shooting-order schedules, and non-destructive
              version history.
            </p>
          </div>
        </section>
      </main>

      <footer className="border-t border-white/[0.06] px-6 py-5 text-xs text-[#80868B] flex flex-wrap items-center justify-between gap-3">
        <span>Dramora · Free creative production workspace</span>
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => onNavigate('terms')}
            className="hover:text-[#E3E3E3]"
          >
            Terms of Service
          </button>
          <button
            type="button"
            onClick={() => onNavigate('privacy')}
            className="hover:text-[#E3E3E3]"
          >
            Privacy Policy
          </button>
        </div>
      </footer>
    </div>
  );
};
