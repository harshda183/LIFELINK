import { NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { Home, Info, LifeBuoy, LogIn, UserPlus, HeartPulse, LayoutDashboard, ClipboardList, Users, LogOut, Menu, X, Activity, MapPinned, History, PackageOpen, MapPin, BellRing, ChevronRight, Compass, ArrowUpRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useState } from 'react';

export default function Layout() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const nav = useNavigate();
  const location = useLocation();
  const pageNames = { '/explore': 'Explore centres', '/about': 'About', '/help': 'Help centre', '/app': 'Overview', '/requests': 'Blood requests', '/centres': 'Explore centres', '/map': 'Nearby GPS map', '/history': 'My activity', '/notifications': 'Blood request alerts', '/profile': 'Donor profile', '/new-request': 'Create request', '/inventory': 'Blood inventory', '/admin': 'Admin insights' };
  const guestLinks = [
    { to: '/', label: 'Home', icon: Home, group: 'WELCOME' },
    { to: '/explore', label: 'Explore centres', icon: MapPinned },
    { to: '/about', label: 'About LifeLink', icon: Info },
    { to: '/help', label: 'Help & safety', icon: LifeBuoy },
    { to: '/login', label: 'Log in', icon: LogIn, group: 'YOUR ACCOUNT' },
    { to: '/register', label: 'Join LifeLink', icon: UserPlus }
  ];
  const memberLinks = [
    { to: '/app', label: 'Overview', icon: LayoutDashboard, group: 'YOUR WORKSPACE' },
    { to: '/requests', label: 'Blood requests', icon: ClipboardList },
    ...(user?.role === 'donor' ? [{ to: '/notifications', label: 'Blood request alerts', icon: BellRing, group: 'DONOR ALERTS' }] : []),
    { to: '/centres', label: 'Explore centres', icon: MapPinned },
    { to: '/map', label: 'Live GPS navigation', icon: Compass, highlight: true },
    ...(user?.role === 'donor' || user?.role === 'hospital' ? [{ to: '/history', label: 'My activity', icon: History, group: 'MY ACCOUNT' }] : []),
    ...(user?.role === 'donor' ? [{ to: '/profile', label: 'Donor profile', icon: Users }] : []),
    ...(user?.role === 'hospital' ? [{ to: '/new-request', label: 'Create request', icon: HeartPulse, group: 'HOSPITAL TOOLS' }, { to: '/inventory', label: 'Blood inventory', icon: PackageOpen }] : []),
    ...(user?.role === 'admin' ? [{ to: '/admin', label: 'Admin insights', icon: Activity, group: 'ADMINISTRATION' }] : []),
    { to: '/about', label: 'About LifeLink', icon: Info, group: 'MORE' },
    { to: '/help', label: 'Help & safety', icon: LifeBuoy }
  ];
  const links = user ? memberLinks : guestLinks;
  return <div className="app-shell app-shell-v2">
    <aside className={`sidebar ${open ? 'show' : ''}`}>
      <div className="brand"><span className="brand-mark"><HeartPulse size={23}/></span><span>LifeLink<small>DONATION NETWORK</small></span></div>
      {user ? <div className="sidebar-profile"><div className="sidebar-avatar">{user.name?.slice(0,1).toUpperCase()}</div><div><b>{user.name}</b><small>{user.role === 'hospital' ? 'Healthcare partner' : user.role === 'admin' ? 'Network administrator' : 'Community donor'}</small></div><span className="sidebar-online"/></div> : <div className="sidebar-profile"><div className="sidebar-avatar"><HeartPulse size={16}/></div><div><b>Welcome, guest</b><small>Browsing LifeLink</small></div></div>}
      <nav className="sidebar-nav">{links.map((link, index) => <div key={link.to}>{link.group && <div className="side-label">{link.group}</div>}<NavLink to={link.to} end={link.to === '/app' || link.to === '/'} className={link.highlight ? 'gps-nav-link' : ''} onClick={() => setOpen(false)}><link.icon size={18}/><span>{link.label}</span>{link.highlight && <span className="nav-live-dot"/>}</NavLink></div>)}</nav>
      <div className="sidebar-bottom"><div className="help-card"><div className="help-icon"><HeartPulse size={17}/></div><b>Every act of care counts.</b><p>Explore your local network and help people find support.</p><NavLink to="/help">Visit help centre <ChevronRight size={13}/></NavLink></div>{user && <button className="logout" onClick={() => { logout(); nav('/login'); }}><LogOut size={17}/> Sign out</button>}<small className="sidebar-version">LIFELINK · COMMUNITY NETWORK</small></div>
    </aside>
    <main className="main-area"><header className="topbar topbar-v2"><button className="mobile-menu" onClick={() => setOpen(!open)} aria-label="Toggle navigation">{open ? <X/> : <Menu/>}</button><div className="crumb"><span>LifeLink</span><ChevronRight size={13}/><b>{pageNames[location.pathname] || 'Workspace'}</b></div><div className="topbar-right"><NavLink to="/explore" className="topbar-explore"><MapPin size={15}/> Find nearby care</NavLink><div className="topbar-notice" title="Community updates"><BellRing size={18}/><i/></div>{user ? <div className="top-user"><div className="avatar">{user.name?.slice(0,1).toUpperCase()}</div><span>{user.name}</span></div> : <NavLink to="/login" className="btn btn-primary topbar-login">Log in</NavLink>}</div></header><div className="page-wrap page-wrap-v2"><Outlet/></div>
      <footer className="lifelink-app-footer">
        <div className="lifelink-footer-main">
          <div className="lifelink-footer-brand"><span className="footer-brand-mark"><HeartPulse size={21}/></span><div><b>LifeLink</b><small>DONATION NETWORK</small></div></div>
          <p className="lifelink-footer-mission">Connecting care with community. Every request shared is a chance to make a difference.</p>
          <div className="lifelink-footer-links"><NavLink to="/about">About LifeLink <ArrowUpRight size={13}/></NavLink><NavLink to="/help">Help & safety <ArrowUpRight size={13}/></NavLink><NavLink to="/explore">Explore centres <ArrowUpRight size={13}/></NavLink></div>
        </div>
        <div className="lifelink-footer-bottom"><span>© {new Date().getFullYear()} LifeLink · Community blood donation network</span><span className="footer-note"><HeartPulse size={13}/> Built around the power of giving.</span></div>
      </footer></main>
  </div>;
}
