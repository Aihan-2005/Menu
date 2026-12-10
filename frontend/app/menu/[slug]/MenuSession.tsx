'use client';
import { Suspense, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import CustomerMenu from '@/components/menu/CustomerMenu';
import { storage } from '@/lib/menuRules';
const validToken = /^[A-Za-z0-9_-]{43}$/;
function MenuRoute({slug}:{slug:string}) {
  const query=useSearchParams();const code=query.get('table')??'';
  return <SessionMenu key={`${slug}:${code}`} slug={slug} code={code}/>;
}
function SessionMenu({slug,code}:{slug:string;code:string}){
 const [token,setToken]=useState<string|null>(null);
 const previous=useRef('');
 const [guestToken, setGuestToken] = useState<string | null>(null);
 useEffect(() => {
  const key = `guest-session:${slug}`;
  const stored = storage.get(key) ?? '';
  const next = validToken.test(stored) ? stored
   : btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  storage.set(key, next);
  setGuestToken(next);
 }, [slug]);
 useEffect(()=>{
  const key=`table-session:${slug}:${code}`;
  const read=()=>{
   const fragment=new URLSearchParams(location.hash.slice(1));
   if(fragment.has('session')){
    const next=fragment.get('session')??'';previous.current=validToken.test(next)&&validToken.test(code)?next:'';
    if(previous.current)storage.set(key,previous.current);else storage.remove(key);
    history.replaceState(history.state,'',location.pathname+location.search);
   }else if(!previous.current){const stored=storage.get(key)??'';previous.current=validToken.test(stored)&&validToken.test(code)?stored:'';}
   setToken(previous.current);
  };
  read();window.addEventListener('hashchange',read);return()=>window.removeEventListener('hashchange',read);
 },[slug,code]);
 if(token===null || guestToken===null)return <p className="p-6" role="status">در حال دریافت منو…</p>;
 return <CustomerMenu key={`${slug}:${code}:${token}`} slug={slug} code={code} token={token || guestToken} orderCode={token ? code : ''}/>;
}
export default function MenuSession({ slug }: { slug: string }) {
 return <Suspense fallback={<p className="p-6" role="status">در حال دریافت منو…</p>}><MenuRoute slug={slug} /></Suspense>;
}
