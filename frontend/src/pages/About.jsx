import { Link } from 'react-router-dom';
import { ArrowRight, HeartHandshake, ShieldCheck, MapPin, Activity, Users, Hospital } from 'lucide-react';

const values = [
  { icon: Users, title: 'A connected community', text: 'Bring donors and hospitals into one coordinated space instead of relying on scattered messages.' },
  { icon: MapPin, title: 'Location-aware discovery', text: 'Help people find nearby healthcare facilities using an optional, permission-based location search.' },
  { icon: ShieldCheck, title: 'Privacy and responsibility', text: 'Keep donor participation voluntary and leave medical eligibility and transfusion decisions to qualified professionals.' },
];

export default function About() {
  return <main className="info-page">
    <section className="info-hero">
      <span className="section-kicker">ABOUT LIFELINK</span>
      <h1>Technology that helps people show up for one another.</h1>
      <p>LifeLink is an academic blood-donation coordination platform designed to connect registered donors, hospitals and administrators through requests, matching and timely updates.</p>
      <div className="hero-actions"><Link className="btn btn-primary" to="/register">Join the network <ArrowRight size={16}/></Link><Link className="btn btn-outline" to="/help">Explore help & safety</Link></div>
    </section>
    <section className="info-grid">{values.map(({icon:Icon,title,text})=><article className="info-card" key={title}><span><Icon size={22}/></span><h2>{title}</h2><p>{text}</p></article>)}</section>
    <section className="info-callout"><div><span className="section-kicker">OUR PURPOSE</span><h2>Make coordination clearer, faster and more responsible.</h2><p>LifeLink is a demonstration project, not a blood bank, emergency service or medical decision tool. Every donation and transfusion must be arranged and verified by authorised healthcare professionals.</p></div><HeartHandshake size={66}/></section>
  </main>;
}
