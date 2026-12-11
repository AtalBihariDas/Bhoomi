'use client';
import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { Button, Input } from '@/components/ui/primitives';

export default function ContactForm({ currentName, currentPhone }: { currentName:string; currentPhone:string }) {
  const [name, setName] = useState(currentName);
  const [phone, setPhone] = useState(currentPhone);
  const [status, setStatus] = useState('');
  const [saving, setSaving] = useState(false);
  const router = useRouter();
  async function save(event:FormEvent) {
    event.preventDefault();
    setSaving(true);
    setStatus('');
    try {
      const response = await fetch('/api/profile', { method:'PATCH', headers:{'Content-Type':'application/json'},
        body:JSON.stringify({ name, phone:phone.trim() || null }) });
      const result = await response.json();
      setStatus(response.ok ? 'Contact information saved.' : result.error);
      if (response.ok) router.refresh();
    } catch {
      setStatus('Contact information could not be saved.');
    } finally {
      setSaving(false);
    }
  }
  return <form className="space-y-4" onSubmit={save}>
    <Input required label="Name" value={name} maxLength={120} onChange={(event) => setName(event.target.value)} />
    <Input label="Private contact phone (optional)" type="tel" value={phone} placeholder="+919876543210" onChange={(event) => setPhone(event.target.value)} />
    <Button type="submit" disabled={saving}>Save contact information</Button>
    {status && <p role="status">{status}</p>}
  </form>;
}
