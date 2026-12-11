import { requirePage } from '@/lib/auth/require-page';
import ContactForm from './ContactForm';

export default async function AccountPage() {
  const profile = await requirePage('/account');
  return <div className="page-shell py-8">
    <div className="ui-card max-w-lg space-y-4 p-6">
      <h1 className="section-title">Account settings</h1>
      <p>{profile.email}</p>
      <ContactForm currentName={profile.full_name} currentPhone={profile.phone ?? ''} />
    </div>
  </div>;
}
