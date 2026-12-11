'use client';

import { useState, type FormEvent } from 'react';
import type { Property } from '@/types';
import { Dialog } from '@/components/ui/Dialog';
import { Button, Input } from '@/components/ui/primitives';

export function EditListing({ property, onClose, onSaved }: {
  property: Property;
  onClose: () => void;
  onSaved: (property: Property) => void;
}) {
  const [title,setTitle] = useState(property.title);
  const [description,setDescription] = useState(property.description);
  const [price,setPrice] = useState(String(property.price));
  const [error,setError] = useState('');
  const [saving,setSaving] = useState(false);
  async function submit(event:FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      const res = await fetch(`/api/properties/${property.id}`,{method:'PATCH',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({title,description,price:Number(price)})});
      const result = await res.json();
      if (!res.ok) throw new Error(result.error);
      onSaved(result.data);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Could not save this listing.');
    } finally {
      setSaving(false);
    }
  }

  return <Dialog title="Edit listing" className="max-w-lg pt-12" onClose={onClose}>
    <form className="space-y-4" onSubmit={submit}>
      <h2 className="font-semibold">Edit listing</h2>
      {['published','paused'].includes(property.status) && <p className="text-sm">Edited listings go back to moderation.</p>}
      <Input label="Title" required maxLength={160} value={title} onChange={(event)=>setTitle(event.target.value)} />
      <label className="block">Description<textarea className="ui-field" required maxLength={6000} value={description} onChange={(event)=>setDescription(event.target.value)} /></label>
      <Input label="Price (INR)" required type="number" min="0" step=".01" value={price} onChange={(event)=>setPrice(event.target.value)} />
      {error && <p role="alert">{error}</p>}
      <Button type="submit" disabled={saving}>Save changes</Button>
    </form>
  </Dialog>;
}
