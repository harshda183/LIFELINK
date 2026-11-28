import { useEffect, useState } from 'react';
import { CalendarDays, Clock3, CheckCircle2, XCircle, ClipboardList, RefreshCw } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function History(){
  const {token,user}=useAuth(); const [rows,setRows]=useState([]); const [error,setError]=useState(''); const [busy,setBusy]=useState(true);
  async function load(){setBusy(true);setError('');try{const data=await api(user?.role==='donor'?'/requests/responses/mine':'/requests/mine',{token});setRows(user?.role==='donor'?data.responses:data.requests);}catch(e){setError(e.message)}finally{setBusy(false)}}
  useEffect(()=>{load()},[]);
  return <><div className="welcome-row"><div><div className="section-kicker">YOUR ACTIVITY</div><h1>{user?.role==='donor'?'Response history':'Request history'}</h1><p>Review your previous activity and request updates.</p></div><button className="btn btn-outline" onClick={load}><RefreshCw size={16}/> Refresh</button></div>
    {error&&<div className="error-box">{error}</div>}{busy?<div className="loading">Loading your activity…</div>:rows.length?<div className="history-list">{rows.map((row)=>{const request=row.request||row;const status=row.status||request.status;return <article className="history-card" key={row._id}><div className="history-icon"><ClipboardList/></div><div className="history-main"><div className="history-heading"><b>{request.hospitalName||request.bloodGroup+' blood request'}</b><span className={`history-status ${status}`}>{status?.replace('_',' ')}</span></div><p><strong>{request.bloodGroup}</strong> · {request.units} unit(s) · {request.city}</p><small><CalendarDays size={14}/> {new Date(row.createdAt||request.createdAt).toLocaleString()}</small>{row.message&&<p className="history-message">{row.message}</p>}</div>{status==='accepted'?<CheckCircle2 className="history-result accepted"/>:status==='declined'?<XCircle className="history-result declined"/>:<Clock3 className="history-result"/>}</article>})}</div>:<div className="empty-state"><div><ClipboardList/></div><h3>No activity yet</h3><p>Your request and response history will appear here when you participate in LifeLink.</p></div>}
  </>
}
