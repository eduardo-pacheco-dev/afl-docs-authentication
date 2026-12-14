import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
} from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ChevronDown,
  Home,
  Launch,
  Logout,
  UserAvatar,
  UserMultiple,
  UserProfile,
} from '@carbon/icons-react';
import { useAuth } from '../auth/AuthProvider';
import { MAIN_MICROFRONTEND_URL } from '../config/microfrontend';
import { BrandGlyph } from './BrandGlyph';

/**
 * Cabeçalho das áreas autenticadas.
 * Exibe o nome completo + avatar e um menu suspenso com Perfil e Sair.
 */
export function AppHeader() {
  const { user, bootstrap, signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [open, setOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const accountRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  // Fecha ao navegar.
  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  // Fecha ao clicar fora.
  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (event: PointerEvent) => {
      if (!accountRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('pointerdown', handlePointerDown);
    return () => document.removeEventListener('pointerdown', handlePointerDown);
  }, [open]);

  // Move o foco para o primeiro item ao abrir.
  useEffect(() => {
    if (!open) return;
    const firstItem = menuRef.current?.querySelector<HTMLButtonElement>(
      '[role="menuitem"]'
    );
    firstItem?.focus();
  }, [open]);

  const closeMenu = (focusTrigger = false) => {
    setOpen(false);
    if (focusTrigger) triggerRef.current?.focus();
  };

  const handleMenuKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const items = Array.from(
      menuRef.current?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]') ??
        []
    );
    if (items.length === 0) return;

    const currentIndex = items.indexOf(
      document.activeElement as HTMLButtonElement
    );

    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        items[(currentIndex + 1) % items.length].focus();
        break;
      case 'ArrowUp':
        event.preventDefault();
        items[(currentIndex - 1 + items.length) % items.length].focus();
        break;
      case 'Home':
        event.preventDefault();
        items[0].focus();
        break;
      case 'End':
        event.preventDefault();
        items[items.length - 1].focus();
        break;
      case 'Escape':
        event.preventDefault();
        closeMenu(true);
        break;
      case 'Tab':
        setOpen(false);
        break;
      default:
        break;
    }
  };

  const handleProfile = () => {
    closeMenu();
    if (location.pathname !== '/perfil') {
      navigate('/perfil');
    }
  };

  const handleHome = () => {
    closeMenu();
    if (location.pathname !== '/inicio') {
      navigate('/inicio');
    }
  };

  const handleOpenPlatform = () => {
    closeMenu();
    window.open(MAIN_MICROFRONTEND_URL, '_blank', 'noopener,noreferrer');
  };

  const handleUsers = () => {
    closeMenu();
    if (location.pathname !== '/usuarios') {
      navigate('/usuarios');
    }
  };

  const handleSignOut = async () => {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await signOut();
    } finally {
      setOpen(false);
      setSigningOut(false);
      navigate('/signin', { replace: true });
    }
  };

  return (
    <header className="app-header">
      <Link
        to="/inicio"
        className="app-header__brand"
        aria-label={bootstrap.appName}
      >
        <BrandGlyph />
        <span className="app-header__brand-label">{bootstrap.appName}</span>
      </Link>

      {user ? (
        <div className="app-header__account" ref={accountRef}>
          <button
            ref={triggerRef}
            type="button"
            className="app-header__user"
            aria-haspopup="menu"
            aria-expanded={open}
            aria-controls="account-menu"
            onClick={() => setOpen((value) => !value)}
          >
            <span className="app-header__avatar" aria-hidden="true">
              <UserAvatar size={20} />
            </span>
            <span className="app-header__name" title={user.name}>
              {user.name}
            </span>
            <ChevronDown
              size={16}
              className="app-header__chevron"
              aria-hidden="true"
            />
          </button>

          {open ? (
            <div
              id="account-menu"
              role="menu"
              aria-label="Menu da conta"
              className="app-header__menu"
              ref={menuRef}
              onKeyDown={handleMenuKeyDown}
            >
              <div className="app-header__menu-header" role="presentation">
                <span className="app-header__menu-name">{user.name}</span>
                <span className="app-header__menu-email">{user.email}</span>
              </div>

              <div className="app-header__menu-divider" role="separator" />

              <button
                type="button"
                role="menuitem"
                className="app-header__menu-item"
                onClick={handleHome}
              >
                <Home size={16} aria-hidden="true" />
                <span>Início</span>
              </button>

              <button
                type="button"
                role="menuitem"
                className="app-header__menu-item"
                onClick={handleProfile}
              >
                <UserProfile size={16} aria-hidden="true" />
                <span>Perfil</span>
              </button>

              {user.role === 'admin' ? (
                <button
                  type="button"
                  role="menuitem"
                  className="app-header__menu-item"
                  onClick={handleUsers}
                >
                  <UserMultiple size={16} aria-hidden="true" />
                  <span>Usuários</span>
                </button>
              ) : null}

              <button
                type="button"
                role="menuitem"
                className="app-header__menu-item"
                onClick={handleOpenPlatform}
              >
                <Launch size={16} aria-hidden="true" />
                <span>Abrir plataforma</span>
              </button>

              <button
                type="button"
                role="menuitem"
                className="app-header__menu-item app-header__menu-item--signout"
                onClick={handleSignOut}
                disabled={signingOut}
              >
                <Logout size={16} aria-hidden="true" />
                <span>{signingOut ? 'Saindo…' : 'Sair'}</span>
              </button>
            </div>
          ) : null}
        </div>
      ) : null}
    </header>
  );
}
