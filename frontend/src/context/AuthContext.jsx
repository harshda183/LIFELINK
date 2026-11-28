import {createContext,useContext,useEffect,useState} from 'react';import {api} from '../services/api';
const C=createContext(null);export const useAuth=()=>useContext(C);
export function AuthProvider({children}){const [user,setUser]=useState(()=>JSON.parse(localStorage.getItem('ll_user')||'null'));const [token,setToken]=useState(()=>localStorage.getItem('ll_access')||'');const [loading,setLoading]=useState(false);
 const save=d=>{setUser(d.user);setToken(d.accessToken);localStorage.setItem('ll_user',JSON.stringify(d.user));localStorage.setItem('ll_access',d.accessToken);localStorage.setItem('ll_refresh',d.refreshToken||localStorage.getItem('ll_refresh')||'');};
 const login=async(email,password)=>{const d=await api('/auth/login',{method:'POST',body:{email,password}});save(d);return d.user};
 const register=async(form)=>{const d=await api('/auth/register',{method:'POST',body:form});save(d);return d.user};
 const logout=async()=>{try{if(token)await api('/auth/logout',{method:'POST',token})}catch{}setUser(null);setToken('');['ll_user','ll_access','ll_refresh'].forEach(k=>localStorage.removeItem(k));};
 useEffect(()=>{if(!token)return;setLoading(true);api('/auth/me',{token}).then(d=>{setUser(d.user);localStorage.setItem('ll_user',JSON.stringify(d.user))}).catch(async()=>{const refreshToken=localStorage.getItem('ll_refresh');if(!refreshToken){logout();return}try{const d=await api('/auth/refresh',{method:'POST',body:{refreshToken}});save(d)}catch{logout()}}).finally(()=>setLoading(false));},[]);
 return <C.Provider value={{user,token,loading,login,register,logout}}>{children}</C.Provider>}
