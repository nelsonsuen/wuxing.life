import { useState, type SyntheticEvent } from 'react';
import { ArrowRight, Check } from 'lucide-react';

interface Props {
  source: string;
  button?: string;
  dark?: boolean;
}

/** Concept B email capture (same localStorage MVP behaviour as Concept A, different skin). */
export default function V2Waitlist({ source, button = 'Join', dark = false }: Props) {
  const [email, setEmail] = useState('');
  const [done, setDone] = useState(false);
  const [err, setErr] = useState('');

  function submit(e: SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setErr('Please enter a valid email.');
      return;
    }
    const key = 'wuxing_waitlist_entries_v1';
    const list = JSON.parse(window.localStorage.getItem(key) || '[]');
    list.push({ email: email.trim(), source, concept: 'B', timestamp: new Date().toISOString() });
    window.localStorage.setItem(key, JSON.stringify(list));
    setDone(true);
  }

  if (done) {
    return (
      <p
        className={`inline-flex items-center gap-2 rounded-full px-5 py-3 text-[14px] ${
          dark ? 'bg-white/10 text-[#F3ECE2]' : 'bg-[#E4EADB] text-[#2F4A3A]'
        }`}
      >
        <Check className="h-4 w-4" /> You're in. First letter arrives at the next seasonal turn.
      </p>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="w-full max-w-md">
      <div
        className={`flex items-center rounded-full p-1.5 ${
          dark ? 'bg-white/10 ring-1 ring-white/15' : 'bg-white ring-1 ring-[#1F2A24]/10'
        }`}
      >
        <label htmlFor={`b-wl-${source}`} className="sr-only">
          Email
        </label>
        <input
          id={`b-wl-${source}`}
          type="email"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            setErr('');
          }}
          placeholder="your@email.com"
          className={`min-w-0 flex-1 bg-transparent px-4 text-[14.5px] focus:outline-none ${
            dark ? 'text-[#F3ECE2] placeholder:text-[#F3ECE2]/50' : 'text-[#1F2A24] placeholder:text-[#8F958F]'
          }`}
        />
        <button
          type="submit"
          className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-[#C0663F] px-5 py-2.5 text-[14px] font-medium text-white transition hover:bg-[#A2522F]"
        >
          {button} <ArrowRight className="h-4 w-4" />
        </button>
      </div>
      {err && <p className="mt-2 pl-4 text-[12.5px] text-[#E59A76]">{err}</p>}
    </form>
  );
}
