import { Trash2, Upload } from 'lucide-react';
import React, { useRef, useState } from 'react';
import { usePreferences } from '../../context/PreferencesContext';
import { ApiError, apiFetch } from '../../services/api';
import type { User } from '../../types';

const MAX_AVATAR_BYTES = 512 * 1024;
const ALLOWED_MIME_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp']);

interface Props {
  profile: User;
  onUpdated: (profile: User, message: string) => void;
  onStatus: (message: string) => void;
  onError: (message: string) => void;
}

export function ProfileSettingsPanel({
  profile,
  onUpdated,
  onStatus,
  onError,
}: Props) {
  const { formatDate } = usePreferences();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [nameInput, setNameInput] = useState(profile.name);
  const [avatarDraft, setAvatarDraft] = useState<string | null>(
    profile.avatarDataUrl ?? null
  );
  const [saving, setSaving] = useState(false);

  const isDirty =
    nameInput.trim() !== profile.name ||
    avatarDraft !== (profile.avatarDataUrl ?? null);

  const handleAvatarSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    onError('');
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_MIME_TYPES.has(file.type)) {
      onError('Invalid image type. Please upload a PNG, JPEG, or WebP image.');
      e.target.value = '';
      return;
    }
    if (file.size > MAX_AVATAR_BYTES) {
      onError('Image size exceeds 512 KB. Please select a smaller image.');
      e.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setAvatarDraft(reader.result);
      }
    };
    reader.onerror = () => {
      onError('Failed to read the selected image file.');
    };
    reader.readAsDataURL(file);
  };

  const handleDiscard = () => {
    setNameInput(profile.name);
    setAvatarDraft(profile.avatarDataUrl ?? null);
    if (fileInputRef.current) fileInputRef.current.value = '';
    onStatus('Unsaved profile changes discarded.');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await apiFetch<{ message: string; profile: User }>(
        '/api/settings/profile',
        {
          method: 'PATCH',
          body: JSON.stringify({
            name: nameInput.trim(),
            avatarDataUrl: avatarDraft,
          }),
        }
      );
      onUpdated(res.profile, res.message);
    } catch (err) {
      onError(err instanceof ApiError ? err.message : 'Unable to save profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-5">
      <div className="pb-3 border-b border-[var(--border-subtle)]">
        <h2 className="text-base font-bold text-[var(--text-primary)]">
          Profile Settings
        </h2>
        <p className="text-xs text-[var(--text-secondary)] mt-0.5">
          Manage your authenticated display name and profile avatar persisted in SQLite.
        </p>
      </div>

      <div className="cs-card rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          {avatarDraft ? (
            <img
              src={avatarDraft}
              alt={nameInput || profile.name}
              className="w-14 h-14 rounded-full object-cover border border-[var(--border-subtle)] shrink-0"
            />
          ) : (
            <div className="w-14 h-14 rounded-full cs-btn-primary font-extrabold text-lg flex items-center justify-center shrink-0">
              {(nameInput || profile.name).charAt(0).toUpperCase()}
            </div>
          )}
          <div>
            <p className="text-sm font-bold text-[var(--text-primary)]">
              {nameInput || profile.name}
            </p>
            <p className="text-xs text-[var(--text-secondary)]">{profile.email}</p>
            <span className="inline-block mt-1 text-[10px] font-semibold px-2 py-0.5 rounded-full cs-card-surface text-[var(--accent)]">
              {profile.role}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            aria-label="Upload avatar image"
            onChange={handleAvatarSelected}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 cs-btn-secondary text-xs font-medium px-3 py-2 rounded-xl cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            Upload Avatar
          </button>
          {avatarDraft && (
            <button
              type="button"
              onClick={() => setAvatarDraft(null)}
              className="inline-flex items-center gap-1 cs-btn-secondary text-xs font-medium px-3 py-2 rounded-xl cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Remove
            </button>
          )}
        </div>
      </div>

      <p className="text-[11px] text-[var(--text-secondary)] -mt-2">
        Accepted avatar formats: PNG, JPEG, or WebP up to 512 KB.
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label
            htmlFor="profile-name"
            className="block text-xs font-medium text-[var(--text-primary)] mb-1.5"
          >
            Display Name
          </label>
          <input
            id="profile-name"
            type="text"
            required
            minLength={2}
            maxLength={80}
            value={nameInput}
            onChange={(e) => setNameInput(e.target.value)}
            className="w-full cs-input rounded-xl px-3.5 py-2.5 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-[var(--text-primary)] mb-1.5">
            Authenticated Email
          </label>
          <input
            type="email"
            disabled
            value={profile.email}
            className="w-full cs-input rounded-xl px-3.5 py-2.5 text-sm opacity-70 cursor-not-allowed"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--border-subtle)]">
        <span className="text-[11px] text-[var(--text-secondary)]">
          Account created:{' '}
          <strong>
            {profile.createdAt ? formatDate(profile.createdAt) : 'N/A'}
          </strong>
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={!isDirty || saving}
            onClick={handleDiscard}
            className="cs-btn-secondary disabled:opacity-40 text-xs font-medium px-4 py-2.5 rounded-xl cursor-pointer"
          >
            Discard Changes
          </button>
          <button
            type="submit"
            disabled={!isDirty || saving}
            className="cs-btn-primary disabled:opacity-40 text-xs font-medium px-5 py-2.5 rounded-xl cursor-pointer"
          >
            {saving ? 'Saving...' : 'Save Profile'}
          </button>
        </div>
      </div>
    </form>
  );
}
