import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, HeartPulse, Users, ClipboardList, MapPin, Plus, Activity, CalendarClock, ShieldCheck, Navigation, Droplets, Sparkles, Clock3, Compass, CircleCheck, Stethoscope, PackageOpen, UserRound, Search, BellRing, ChevronRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import RequestCard from '../components/RequestCard';

export default function Dashboard() {
  const { user, token } = useAuth();
  const [items, setItems] = useState([]);
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');
  async function load() {
    try {
      const data = await api('/requests?limit=6', { token });
      setItems(data.requests || []);
      if (user.role === 'admin') { const result = await api('/requests/stats', { token }); setStats(result.stats); }
    } catch (e) { setError(e.message); }
  }
  useEffect(() => { load(); }, []);
  const firstName = user?.name?.split(' ')[0] || 'there';
  const isDonor = user?.role === 'donor';
  const isHospital = user?.role === 'hospital';
  const isAdmin = user?.role === 'admin';
  return <div className="workspace-dashboard">
    <section className="workspace-welcome"><div className="workspace-welcome-copy"><span className="section-kicker">YOUR LIFELINK WORKSPACE</span><h1>Good {new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 17 ? 'afternoon' : 'evening'}, {firstName}<span className="wave">✦</span></h1><p>{isDonor ? 'Your readiness can make a difference. Find nearby opportunities and stay connected to people who need help.' : isHospital ? 'Coordinate urgent blood requests, manage your inventory and connect with eligible donors.' : 'Here is your overview of the LifeLink community and its activity.'}</p><div className="welcome-actions"><Link className="btn btn-primary" to="/explore"><MapPin size={16}/> Explore nearby places</Link>{isHospital && <Link className="btn btn-light" to="/new-request"><Plus size={16}/> Create request</Link>}{isDonor && <Link className="btn btn-light" to="/profile"><UserRound size={16}/> Update donor profile</Link>}</div></div><div className="workspace-welcome-art"><div className="welcome-orbit orbit-one"/><div className="welcome-orbit orbit-two"/><div className="welcome-heart"><HeartPulse size={62}/></div><div className="welcome-floating floating-one"><MapPin size={17}/><span>Care nearby</span></div><div className="welcome-floating floating-two"><CircleCheck size={17}/><span>Community first</span></div><span className="welcome-spark spark-one">✳</span><span className="welcome-spark spark-two">+</span></div><div className="welcome-bottom-note"><ShieldCheck size={14}/> Your account and location details are handled with care. GPS is activated only when you request it.</div></section>

    {isAdmin && stats && <div className="metric-grid"><Metric icon={Users} label="Registered donors" value={stats.totalDonors}/><Metric icon={ClipboardList} label="Total requests" value={stats.totalRequests}/><Metric icon={Activity} label="Open requests" value={stats.openRequests}/></div>}

    <section className="workspace-section"><div className="workspace-section-heading"><div><span className="section-kicker">YOUR NEXT STEP</span><h2>What would you like to do?</h2><p>Quick access to the most useful tools in your workspace.</p></div><span className="workspace-status"><i/> Network tools ready</span></div><div className="workspace-action-grid">
      <ActionCard to="/explore" icon={MapPin} title="Find nearby centres" text="Search blood banks, hospitals and clinics with real map listings." tone="rose" label="Explore places"/>
      <ActionCard to="/map" icon={Navigation} title="Live GPS map" text="Share your location, see your position and plan a driving route." tone="lavender" label="Open GPS"/>
      <ActionCard to="/requests" icon={HeartPulse} title="Blood requests" text="Browse open requests and see where support is needed." tone="peach" label="View requests"/>
      {isDonor && <ActionCard to="/profile" icon={UserRound} title="Donor profile" text="Keep your blood group and contact details up to date." tone="mint" label="Manage profile"/>}
      {isHospital && <ActionCard to="/new-request" icon={Plus} title="Create a request" text="Share an urgent requirement with the donor community." tone="mint" label="Post request"/>}
      {isHospital && <ActionCard to="/inventory" icon={PackageOpen} title="Blood inventory" text="Review available units and update stock records." tone="peach" label="Manage stock"/>}
      {isAdmin && <ActionCard to="/admin" icon={Activity} title="Network insights" text="Review platform activity and administration tools." tone="mint" label="Open insights"/>}
    </div></section>

    {isDonor && <section className="donor-readiness-panel"><div className="readiness-icon"><Droplets size={25}/></div><div className="readiness-copy"><span className="section-kicker">DONOR READINESS</span><h3>A few details can make coordination easier.</h3><p>Check that your profile and contact information are current. Donation eligibility and timing must always be confirmed by a qualified healthcare professional.</p><Link to="/profile" className="text-link">Review my donor profile <ArrowUpRight size={15}/></Link></div><div className="readiness-stamp"><HeartPulse size={23}/><b>Give with care</b><small>Stay informed</small></div></section>}
    {isHospital && <section className="hospital-command-panel"><div><span className="section-kicker">HOSPITAL DESK</span><h2>Every minute matters.</h2><p>Keep requests clear and inventory current so donors can respond with useful information.</p><div className="command-links"><Link to="/new-request"><Plus size={15}/> New blood request</Link><Link to="/inventory"><PackageOpen size={15}/> Update inventory</Link></div></div><div className="command-illustration"><Stethoscope size={48}/><HeartPulse size={30}/></div></section>}

    <section className="workspace-section"><div className="workspace-section-heading"><div><span className="section-kicker">LIVE NETWORK</span><h2>{isDonor ? 'Requests that may need you' : 'Recent blood requests'}</h2><p>Latest active requests shared by the LifeLink community.</p></div><Link to="/requests" className="text-link">View all requests <ArrowUpRight size={16}/></Link></div>{error && <div className="error-box">{error}. Check that the backend is running and MongoDB is connected.</div>}{items.length ? <div className="request-grid">{items.map(item => <RequestCard key={item._id} item={item} onChange={load}/>)}</div> : <div className="workspace-empty"><div><HeartPulse size={28}/></div><h3>No active requests at the moment</h3><p>New requests will appear here when hospitals share a requirement.</p>{isHospital && <Link className="btn btn-primary" to="/new-request"><Plus size={15}/> Create first request</Link>}</div>}</section>

    <section className="workspace-footer-grid"><div className="workspace-tip"><div className="tip-icon"><Sparkles size={19}/></div><div><span className="section-kicker">LIFELINK TIP</span><b>Use the map before you travel</b><p>Check facility contact details and opening hours. Call ahead to confirm services and availability.</p><Link to="/explore">Explore facilities <ArrowUpRight size={14}/></Link></div></div><div className="workspace-tip"><div className="tip-icon"><ShieldCheck size={19}/></div><div><span className="section-kicker">SAFETY FIRST</span><b>Medical decisions need professionals</b><p>LifeLink supports coordination. Donation eligibility, compatibility and transfusion decisions belong to qualified clinicians.</p><Link to="/help">Read help & safety <ArrowUpRight size={14}/></Link></div></div></section>
  </div>;
}
function Metric({ icon: Icon, label, value }) { return <div className="metric-card"><span><Icon size={19}/></span><small>{label}</small><b>{value}</b><em>Across the network</em></div>; }
function ActionCard({ to, icon: Icon, title, text, tone, label }) { return <Link to={to} className={`workspace-action-card ${tone}`}><span className="action-card-icon"><Icon size={21}/></span><span className="action-card-copy"><b>{title}</b><small>{text}</small><em>{label} <ArrowUpRight size={14}/></em></span><ChevronRight className="action-card-chevron" size={18}/></Link>; }
