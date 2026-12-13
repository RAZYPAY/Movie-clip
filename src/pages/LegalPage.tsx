import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

export function LegalPage({ type }: { type: 'privacy' | 'terms' | 'copyright' }) {
  const content = {
    privacy: {
      title: 'Privacy Policy',
      updated: 'December 2026',
      sections: [
        {
          heading: '1. Information We Collect',
          body: 'Movie Clip Hub collects only the account information needed to authenticate you (email address, display username, and optional avatar) and your personal saved favorites and playback logs.',
        },
        {
          heading: '2. Data Isolation & Security',
          body: 'Private account metadata such as your email address and role are isolated from public profile records and protected by strict server-enforced database security rules. Only you and authorized administrators can view your private profile details.',
        },
        {
          heading: '3. Third-Party Services & Embedded Media',
          body: 'When playing clips hosted on permitted external embed providers (such as YouTube nocookie, Vimeo, or Internet Archive), those third-party players may process standard playback telemetry under their respective privacy policies.',
        },
      ],
    },
    terms: {
      title: 'Terms & Conditions',
      updated: 'December 2026',
      sections: [
        {
          heading: '1. Authorized Content Only',
          body: 'Movie Clip Hub strictly indexes legally licensed, public-domain, Creative Commons, and owner-uploaded clips. Uploading or linking unauthorized copyrighted motion picture content is strictly prohibited.',
        },
        {
          heading: '2. Acceptable Use',
          body: 'Users agree not to scrape, automate bulk downloads, bypass playback permissions, or attempt unauthorized access to administrative endpoints or protected storage buckets.',
        },
        {
          heading: '3. Account Responsibilities',
          body: 'You are responsible for maintaining the security of your credentials and for all activity conducted under your account. Administrators reserve the right to suspend accounts violating licensing or platform rules.',
        },
      ],
    },
    copyright: {
      title: 'Copyright & Takedown Policy',
      updated: 'December 2026',
      sections: [
        {
          heading: '1. Zero-Tolerance for Unlicensed Media',
          body: 'Every clip entry in Movie Clip Hub requires explicit license classification (Public Domain, Creative Commons, Licensed Studio, or Owner Upload) and rights-holder attribution before publication.',
        },
        {
          heading: '2. Submitting a DMCA / Rights Takedown Notice',
          body: 'If you are a copyright owner or authorized agent and believe any clip hosted or embedded on Movie Clip Hub infringes your rights, please provide: (a) identification of the copyrighted work, (b) the exact clip URL on Movie Clip Hub, (c) your contact information, and (d) a good-faith statement of ownership.',
        },
        {
          heading: '3. Prompt Removal',
          body: 'Verified takedown notices are reviewed promptly by platform administrators, and contested clips are archived or permanently removed from public indexing upon verification.',
        },
      ],
    },
  }[type];

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <Link
        to="/"
        className="inline-flex items-center gap-2 text-xs font-medium text-zinc-400 hover:text-white transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Home
      </Link>

      <div className="space-y-2 pb-6 border-b border-white/10">
        <p className="text-xs text-violet-300 font-medium">
          Last updated {content.updated}
        </p>
        <h1 className="font-display text-3xl font-bold text-white tracking-tight">
          {content.title}
        </h1>
      </div>

      <div className="space-y-8">
        {content.sections.map((sec) => (
          <section key={sec.heading} className="space-y-2">
            <h2 className="font-display text-lg font-semibold text-white">
              {sec.heading}
            </h2>
            <p className="text-sm text-zinc-300 leading-relaxed">{sec.body}</p>
          </section>
        ))}
      </div>
    </div>
  );
}
