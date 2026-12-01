import React from 'react';
import {
  FileText,
  LogIn,
  LogOut,
  Settings,
  Shield,
  User,
  UserPlus,
} from 'lucide-react';
import type { AuthSession, MainRoute } from '../../types';
import { DropdownMenu, type DropdownMenuItem } from '../../components/ui/dropdown-menu';

interface ProfileMenuProps {
  session: AuthSession;
  onNavigate: (route: MainRoute) => void;
  onSignOut: () => void;
  compact?: boolean;
}

export const ProfileMenu: React.FC<ProfileMenuProps> = ({
  session,
  onNavigate,
  onSignOut,
  compact = false,
}) => {
  const signedIn = session.signedIn && !session.sessionExpired && session.user;

  const items: DropdownMenuItem[] = signedIn
    ? [
        {
          id: 'profile',
          label: 'Profile',
          icon: <User className="h-3.5 w-3.5" />,
          onSelect: () => onNavigate('settings'),
        },
        {
          id: 'settings',
          label: 'Settings',
          icon: <Settings className="h-3.5 w-3.5" />,
          onSelect: () => onNavigate('settings'),
        },
        {
          id: 'signout',
          label: 'Sign out',
          icon: <LogOut className="h-3.5 w-3.5" />,
          danger: true,
          onSelect: onSignOut,
        },
      ]
    : [
        {
          id: 'signin',
          label: 'Sign in',
          icon: <LogIn className="h-3.5 w-3.5" />,
          onSelect: () => onNavigate('signin'),
        },
        {
          id: 'signup',
          label: 'Create account',
          icon: <UserPlus className="h-3.5 w-3.5" />,
          onSelect: () => onNavigate('signup'),
        },
        {
          id: 'terms',
          label: 'Terms of Service',
          icon: <FileText className="h-3.5 w-3.5" />,
          onSelect: () => onNavigate('terms'),
        },
        {
          id: 'privacy',
          label: 'Privacy Policy',
          icon: <Shield className="h-3.5 w-3.5" />,
          onSelect: () => onNavigate('privacy'),
        },
      ];

  const header = signedIn ? (
    <div className="space-y-0.5">
      <p className="truncate font-medium text-[#F1F3F4]">{session.user!.name}</p>
      <p className="truncate text-[11px] text-[#80868B]">{session.user!.email}</p>
      <p className="truncate text-[10px] text-[#A8C7FA]">
        {session.user!.workspaceName}
      </p>
    </div>
  ) : (
    <div className="space-y-0.5">
      <p className="font-medium text-[#F1F3F4]">Visitor</p>
      <p className="text-[11px] text-[#80868B]">
        Sign in to save projects and workspaces
      </p>
    </div>
  );

  return (
    <DropdownMenu
      ariaLabel="Account menu"
      align="right"
      header={header}
      items={items}
      trigger={
        <button
          type="button"
          aria-label={signedIn ? 'Open account menu' : 'Sign in or create account'}
          className="flex items-center gap-2 rounded-full border border-white/10 bg-[#1B1C1E] px-2.5 py-1.5 text-xs text-[#E3E3E3] hover:bg-[#242629] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A8C7FA]"
        >
          {signedIn && session.user?.avatarUrl ? (
            <img
              src={session.user.avatarUrl}
              alt={session.user.name}
              referrerPolicy="no-referrer"
              className="h-6 w-6 rounded-full object-cover"
            />
          ) : (
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#282A2C] text-[#A8C7FA]">
              <User className="h-3.5 w-3.5" />
            </span>
          )}
          {!compact && (
            <span className="max-w-[120px] truncate font-medium">
              {signedIn ? session.user!.name : 'Account'}
            </span>
          )}
        </button>
      }
    />
  );
};
