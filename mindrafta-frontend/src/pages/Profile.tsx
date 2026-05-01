import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import {
  apiFetchProfile,
  apiUpdateProfile,
  apiChangePassword,
  apiGetStreakData,
} from '../api/api';
import { useAuth } from '../context/AuthContext';
import { User } from '../types/common';
import LoadingSpinner from '../components/common/LoadingSpinner';
import { Button } from '../components/ui/Button';

interface ProfileForm {
  name: string;
  course: string;
  college: string;
  university: string;
  learningStyle: string;
}

interface PasswordForm {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

interface StreakData {
  currentStreak: number;
  longestStreak: number;
  totalXP: number;
  badges: Array<{ id: string; name: string; description: string }>;
}

const LEARNING_STYLES = ['visual', 'auditory', 'kinesthetic', 'reading', 'balanced', 'mixed'];

const Profile: React.FC = () => {
  const { user } = useAuth();
  const [profile, setProfile] = useState<User | null>(null);
  const [streak, setStreak] = useState<StreakData | null>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  const profileForm = useForm<ProfileForm>();
  const passwordForm = useForm<PasswordForm>();

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [pRes, sRes] = await Promise.all([apiFetchProfile(), apiGetStreakData()]);
        if (cancelled) return;
        const p = pRes.data?.data ?? null;
        if (p) {
          setProfile(p);
          profileForm.reset({
            name: p.name || '',
            course: p.course || '',
            college: (p as any).college || '',
            university: (p as any).university || '',
            learningStyle: (p as any).learningStyle || 'balanced',
          });
        }
        if (sRes.data?.data) setStreak(sRes.data.data);
      } catch {
        toast.error('Failed to load profile');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const onSaveProfile = async (data: ProfileForm) => {
    setSavingProfile(true);
    try {
      const res = await apiUpdateProfile(data);
      if (res.data?.success) {
        toast.success('Profile updated');
        setProfile(res.data.data);
        setEditing(false);
      }
    } catch (e: any) {
      toast.error(e?.response?.data?.msg || 'Failed to update profile');
    } finally {
      setSavingProfile(false);
    }
  };

  const onChangePassword = async (data: PasswordForm) => {
    if (data.newPassword !== data.confirmPassword) {
      toast.error('New passwords do not match');
      return;
    }
    if (data.newPassword.length < 6) {
      toast.error('New password must be at least 6 characters');
      return;
    }
    setSavingPassword(true);
    try {
      await apiChangePassword(data.currentPassword, data.newPassword);
      toast.success('Password updated. Use your new password next time you log in.');
      passwordForm.reset();
      setShowPasswordForm(false);
    } catch (e: any) {
      toast.error(e?.response?.data?.msg || 'Failed to change password');
    } finally {
      setSavingPassword(false);
    }
  };

  if (loading) return <div className="p-12"><LoadingSpinner /></div>;

  if (!profile) {
    return (
      <div className="max-w-2xl mx-auto p-6 text-slate-600 dark:text-slate-400">
        Could not load profile.
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto p-6">
      <h1 className="text-3xl font-bold text-slate-800 dark:text-slate-100 mb-1">Your profile</h1>
      <p className="text-slate-600 dark:text-slate-400 mb-8">
        Tell Mindrafta about your studies — it tunes notes and study plans to your context.
      </p>

      <section className="bg-white dark:bg-slate-800 rounded-2xl p-6 shadow mb-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-100">Account details</h2>
          {!editing && (
            <Button variant="outline" size="sm" onClick={() => setEditing(true)}>Edit</Button>
          )}
        </div>

        {!editing ? (
          <dl className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div><dt className="text-slate-500">Name</dt><dd className="text-slate-800 dark:text-slate-100">{profile.name}</dd></div>
            <div><dt className="text-slate-500">Email</dt><dd className="text-slate-800 dark:text-slate-100">{profile.email}</dd></div>
            <div><dt className="text-slate-500">Course</dt><dd className="text-slate-800 dark:text-slate-100">{profile.course || '—'}</dd></div>
            <div><dt className="text-slate-500">College</dt><dd className="text-slate-800 dark:text-slate-100">{(profile as any).college || '—'}</dd></div>
            <div><dt className="text-slate-500">University</dt><dd className="text-slate-800 dark:text-slate-100">{(profile as any).university || '—'}</dd></div>
            <div><dt className="text-slate-500">Learning style</dt><dd className="text-slate-800 dark:text-slate-100 capitalize">{(profile as any).learningStyle || '—'}</dd></div>
          </dl>
        ) : (
          <form onSubmit={profileForm.handleSubmit(onSaveProfile)} className="space-y-4">
            <Field label="Name" {...profileForm.register('name', { required: true, minLength: 1 })} />
            <Field label="Course" {...profileForm.register('course')} />
            <Field label="College" {...profileForm.register('college')} />
            <Field label="University" {...profileForm.register('university')} />
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                Learning style
              </label>
              <select
                {...profileForm.register('learningStyle')}
                className="w-full p-3 rounded-xl border border-slate-300 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
              >
                {LEARNING_STYLES.map(s => <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>)}
              </select>
            </div>
            <div className="flex gap-2">
              <Button type="submit" variant="primary" disabled={savingProfile}>
                {savingProfile ? 'Saving…' : 'Save'}
              </Button>
              <Button type="button" variant="outline" onClick={() => setEditing(false)}>Cancel</Button>
            </div>
          </form>
        )}
      </section>

      {streak && (
        <section className="bg-white dark:bg-slate-800 rounded-2xl p-6 shadow mb-6">
          <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-100 mb-4">Activity</h2>
          <div className="grid grid-cols-3 gap-4">
            <Stat label="Streak" value={`🔥 ${streak.currentStreak}`} note={`Longest: ${streak.longestStreak}`} />
            <Stat label="Total XP" value={`⚡ ${streak.totalXP}`} />
            <Stat label="Badges" value={`🏅 ${streak.badges?.length || 0}`} />
          </div>
        </section>
      )}

      <section className="bg-white dark:bg-slate-800 rounded-2xl p-6 shadow">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-100">Password</h2>
          {!showPasswordForm && (
            <Button variant="outline" size="sm" onClick={() => setShowPasswordForm(true)}>Change</Button>
          )}
        </div>
        {showPasswordForm && (
          <form onSubmit={passwordForm.handleSubmit(onChangePassword)} className="space-y-4">
            <Field type="password" label="Current password" {...passwordForm.register('currentPassword', { required: true })} />
            <Field type="password" label="New password" {...passwordForm.register('newPassword', { required: true, minLength: 6 })} />
            <Field type="password" label="Confirm new password" {...passwordForm.register('confirmPassword', { required: true })} />
            <div className="flex gap-2">
              <Button type="submit" variant="primary" disabled={savingPassword}>
                {savingPassword ? 'Updating…' : 'Update password'}
              </Button>
              <Button type="button" variant="outline" onClick={() => { setShowPasswordForm(false); passwordForm.reset(); }}>Cancel</Button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
};

const Field = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement> & { label: string }>(
  ({ label, ...rest }, ref) => (
    <div>
      <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{label}</label>
      <input
        ref={ref}
        {...rest}
        className="w-full p-3 rounded-xl border border-slate-300 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
      />
    </div>
  )
);

const Stat: React.FC<{ label: string; value: string; note?: string }> = ({ label, value, note }) => (
  <div className="text-center">
    <div className="text-2xl font-bold text-indigo-600">{value}</div>
    <div className="text-xs text-slate-500">{label}</div>
    {note && <div className="text-xs text-slate-400 mt-1">{note}</div>}
  </div>
);

export default Profile;
