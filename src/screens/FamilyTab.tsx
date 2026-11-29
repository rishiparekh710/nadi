// Family: who is looking out for you, their live link, and a one-message summary of the week for the doctor.

import { useState } from 'react';
import { ArrowUpRight, Copy, MessageCircle, Stethoscope, Users } from 'lucide-react';
import { Aura } from '../components/ui';
import { useDiary } from '../app/store';
import { doctorSummary } from '../lib/advice';
import { UI, fill } from '../lib/i18n';
import type { Home } from '../lib/types';
import { W } from '../lib/words';

export function FamilyTab({ home }: { home: Home }) {
  const s = useDiary();
  const lang = home.lang;
  const [copied, setCopied] = useState(false);
  const url = `${location.origin}/f/${home.code}`;
  const share = `https://wa.me/${home.familyPhone ?? ''}?text=${encodeURIComponent(fill(UI.familyMsg[lang], { url }))}`;
  const doctor = `https://wa.me/?text=${encodeURIComponent(doctorSummary(s.entries, home.name, lang))}`;
  const copy = async () => { try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 1600); } catch { /* not allowed here */ } };

  return (
    <>
      <Aura />
      <main className="page">
        <header className="top enter"><div><div className="eyebrow">{W.family[lang]}</div><h1>{W.familyTitle[lang]}</h1></div></header>

        <section className="glass card enter enter-2">
          <div className="row" style={{ marginBottom: 12 }}>
            <span className="iconbtn lg" style={{ background: 'var(--brand)', color: '#fff', border: 0 }}><Users size={22} strokeWidth={1.6} /></span>
            <div className="grow">
              <h2 style={{ margin: 0 }}>{home.familyName ?? '—'}</h2>
              {home.familyPhone && <div className="fine">+{home.familyPhone}</div>}
            </div>
          </div>
          <p className="muted">{W.familyBody[lang]}</p>
          <div className="linkbox"><span>{url.replace(/^https?:\/\//, '')}</span><button className="chip" onClick={copy}><Copy size={15} /> {copied ? W.copied[lang] : W.copy[lang]}</button></div>
          <a className="btn primary" style={{ marginTop: 14 }} href={share} target="_blank" rel="noreferrer"><MessageCircle size={19} /> {W.sendLink[lang]}</a>
          <a className="btn quiet" href={`/f/${home.code}`} target="_blank" rel="noreferrer">{W.preview[lang]} <ArrowUpRight size={17} /></a>
        </section>

        <section className="glass card enter enter-3">
          <div className="row" style={{ marginBottom: 8 }}><Stethoscope size={20} strokeWidth={1.6} /><h3 style={{ margin: 0 }}>{W.doctorTitle[lang]}</h3></div>
          <p className="muted">{W.doctorBody[lang]}</p>
          <pre className="fine" style={{ whiteSpace: 'pre-wrap', fontFamily: 'var(--mono)', background: 'rgba(255,255,255,.6)', padding: 14, borderRadius: 14, margin: '6px 0 0' }}>{doctorSummary(s.entries, home.name, lang)}</pre>
          <a className="btn ghost" style={{ marginTop: 14 }} href={doctor} target="_blank" rel="noreferrer"><MessageCircle size={19} /> {W.sendDoctor[lang]}</a>
        </section>
      </main>
    </>
  );
}
