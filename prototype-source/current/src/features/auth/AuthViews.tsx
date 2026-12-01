import React, { useState } from 'react';
import { ArrowLeft, CheckCircle2, Lock, Shield } from 'lucide-react';
import type { MainRoute } from '../../types';
import { DEMO_USER, POLICY_VERSIONS } from '../../lib/mockService';
import { DramoraMark } from '../../components/DramoraMark';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';

interface AuthViewsProps {
  route: 'signin' | 'signup' | 'terms' | 'privacy';
  sessionExpired?: boolean;
  onNavigate: (route: MainRoute) => void;
  onCompleteSignIn: (payload: {
    name: string;
    email: string;
    tosVersion?: string;
    privacyVersion?: string;
  }) => void;
}

export const AuthViews: React.FC<AuthViewsProps> = ({
  route,
  sessionExpired = false,
  onNavigate,
  onCompleteSignIn,
}) => {
  const [name, setName] = useState(DEMO_USER.name);
  const [email, setEmail] = useState(DEMO_USER.email);
  const [password, setPassword] = useState('••••••••••••');
  const [acceptedTos, setAcceptedTos] = useState(false);
  const [acceptedPrivacy, setAcceptedPrivacy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (route === 'terms' || route === 'privacy') {
    const isTerms = route === 'terms';
    return (
      <div className="min-h-screen bg-[#131314] text-[#E3E3E3] px-4 py-8 sm:px-8">
        <div className="mx-auto max-w-2xl space-y-6">
          <button
            type="button"
            onClick={() => onNavigate('landing')}
            className="inline-flex items-center gap-1.5 text-xs text-[#9AA0A6] hover:text-[#F1F3F4]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Dramora</span>
          </button>

          <div className="border-b border-white/[0.06] pb-4 space-y-1">
            <div className="flex items-center gap-2 text-xs text-[#A8C7FA]">
              <Shield className="h-3.5 w-3.5" />
              <span>
                {isTerms ? POLICY_VERSIONS.terms : POLICY_VERSIONS.privacy}
              </span>
            </div>
            <h1 className="font-display text-2xl font-semibold text-[#F1F3F4]">
              {isTerms ? 'Terms of Service' : 'Privacy Policy'}
            </h1>
          </div>

          <div className="space-y-4 text-sm text-[#C4C7C5] leading-relaxed">
            {isTerms ? (
              <>
                <p>
                  Dramora provides a creative planning, writing, and production
                  preparation workspace. Dramora does not render or generate
                  video or image media files; external generation occurs on
                  third-party platforms you choose.
                </p>
                <p>
                  You retain full creative authority and ownership over your
                  scripts, documents, prompt drafts, entity bibles, and
                  production schedules. AI suggestions inside Dramora remain
                  proposals until you explicitly accept them.
                </p>
                <p>
                  Dramora is free to use. When usage quotas are reached, AI
                  responses pause cleanly while your manual editing, export, and
                  organization tools remain fully usable.
                </p>
              </>
            ) : (
              <>
                <p>
                  Your project content is processed by external AI providers to
                  prepare creative deliverables you request. Dramora does not
                  use your private projects to train its own AI models.
                </p>
                <p>
                  All projects are Private by default. You may export a full
                  JSON backup or delete your account at any time from Settings.
                </p>
                <p>
                  In this local prototype build, session details and workspace
                  edits are simulated in browser state without external database
                  transmission.
                </p>
              </>
            )}
          </div>
        </div>
      </div>
    );
  }

  const isSignUp = route === 'signup';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) {
      setError('Enter your email address.');
      return;
    }
    if (isSignUp) {
      if (!name.trim()) {
        setError('Enter your display name.');
        return;
      }
      if (!acceptedTos || !acceptedPrivacy) {
        setError(
          'You must accept both the Terms of Service and Privacy Policy to create an account.'
        );
        return;
      }
    }
    setError(null);
    onCompleteSignIn({
      name: name.trim() || DEMO_USER.name,
      email: email.trim(),
      tosVersion: POLICY_VERSIONS.terms,
      privacyVersion: POLICY_VERSIONS.privacy,
    });
  };

  return (
    <div className="min-h-screen bg-[#131314] text-[#E3E3E3] flex flex-col justify-center px-4 py-10">
      <div className="mx-auto w-full max-w-md space-y-6">
        <button
          type="button"
          onClick={() => onNavigate('landing')}
          className="inline-flex items-center gap-1.5 text-xs text-[#9AA0A6] hover:text-[#F1F3F4]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back</span>
        </button>

        {sessionExpired && (
          <div
            role="status"
            className="rounded-2xl border border-[#F4C46D]/30 bg-[#252015] px-4 py-3 text-xs text-[#F4C46D] space-y-1"
          >
            <p className="font-medium">Session expired – sign in again</p>
            <p className="text-[#D8C395]">
              Your saved work and unsaved local edits remain preserved. Sign in
              below to resume your workspace.
            </p>
          </div>
        )}

        <div className="rounded-2xl border border-white/10 bg-[#18191B] p-6 space-y-5">
          <div className="flex items-center gap-2.5">
            <DramoraMark size={20} className="text-[#E3E3E3]" />
            <div>
              <h1 className="font-display text-lg font-semibold text-[#F1F3F4]">
                {isSignUp ? 'Create Dramora account' : 'Sign in to Dramora'}
              </h1>
              <p className="text-xs text-[#80868B]">
                Mock local authentication · Free creative production workspace
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {isSignUp && (
              <div className="space-y-1.5">
                <label
                  htmlFor="auth-name"
                  className="block text-xs font-medium text-[#C4C7C5]"
                >
                  Name
                </label>
                <Input
                  id="auth-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Maya Lin"
                />
              </div>
            )}

            <div className="space-y-1.5">
              <label
                htmlFor="auth-email"
                className="block text-xs font-medium text-[#C4C7C5]"
              >
                Email
              </label>
              <Input
                id="auth-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@studio.com"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="auth-password"
                className="block text-xs font-medium text-[#C4C7C5]"
              >
                Password
              </label>
              <Input
                id="auth-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            {isSignUp && (
              <div className="space-y-2.5 rounded-xl bg-[#131314] p-3 text-xs text-[#C4C7C5]">
                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={acceptedTos}
                    onChange={(e) => setAcceptedTos(e.target.checked)}
                    className="mt-0.5 rounded border-white/20 bg-[#1B1C1E]"
                  />
                  <span>
                    I accept the{' '}
                    <button
                      type="button"
                      onClick={() => onNavigate('terms')}
                      className="text-[#A8C7FA] hover:underline"
                    >
                      Terms of Service
                    </button>{' '}
                    <span className="text-[#80868B]">
                      ({POLICY_VERSIONS.terms})
                    </span>
                  </span>
                </label>
                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={acceptedPrivacy}
                    onChange={(e) => setAcceptedPrivacy(e.target.checked)}
                    className="mt-0.5 rounded border-white/20 bg-[#1B1C1E]"
                  />
                  <span>
                    I accept the{' '}
                    <button
                      type="button"
                      onClick={() => onNavigate('privacy')}
                      className="text-[#A8C7FA] hover:underline"
                    >
                      Privacy Policy
                    </button>{' '}
                    <span className="text-[#80868B]">
                      ({POLICY_VERSIONS.privacy})
                    </span>
                  </span>
                </label>
              </div>
            )}

            {error && (
              <p role="alert" className="text-xs font-medium text-[#F2B8B5]">
                {error}
              </p>
            )}

            <Button type="submit" className="w-full">
              <Lock className="h-3.5 w-3.5" />
              <span>{isSignUp ? 'Create account' : 'Sign in'}</span>
            </Button>
          </form>

          <div className="flex items-center justify-between border-t border-white/[0.06] pt-4 text-xs text-[#80868B]">
            <button
              type="button"
              onClick={() => onNavigate(isSignUp ? 'signin' : 'signup')}
              className="text-[#A8C7FA] hover:underline"
            >
              {isSignUp ? 'Already have an account? Sign in' : 'Create an account'}
            </button>

            {!isSignUp && (
              <button
                type="button"
                onClick={() =>
                  onCompleteSignIn({
                    name: DEMO_USER.name,
                    email: DEMO_USER.email,
                    tosVersion: POLICY_VERSIONS.terms,
                    privacyVersion: POLICY_VERSIONS.privacy,
                  })
                }
                className="inline-flex items-center gap-1 text-[#C4C7C5] hover:text-[#F1F3F4]"
              >
                <CheckCircle2 className="h-3.5 w-3.5 text-[#81C995]" />
                <span>Quick demo sign in</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
