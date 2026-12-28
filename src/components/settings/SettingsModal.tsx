import { useState } from 'react';
import { Moon, Sun, X } from 'lucide-react';
import { assistantModels, defaultAssistantModel } from '@/config/assistantModels';
import { authService } from '@/services/authService';
import { useAuthStore } from '@/store/authStore';
import { useThemeStore } from '@/store/themeStore';

interface SettingsModalProps {
  onClose: () => void;
}

export function SettingsModal({ onClose }: SettingsModalProps) {
  const { user, setUser } = useAuthStore();
  const { theme, setTheme } = useThemeStore();
  const [apiKey, setApiKey] = useState(user?.llmApiKey || '');
  const [model, setModel] = useState(user?.llmModel || defaultAssistantModel);
  const [selectedTheme, setSelectedTheme] = useState(user?.theme || theme);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const savedModel = user?.llmModel;
  const models = savedModel && !assistantModels.some(({ id }) => id === savedModel)
    ? [...assistantModels, { id: savedModel, name: savedModel, description: 'Your previously selected model.' }]
    : assistantModels;

  async function save() {
    if (!user || saving) return;
    const settings = { llmApiKey: apiKey.trim(), llmModel: model, theme: selectedTheme };
    setSaving(true);
    setError('');
    try {
      await authService.updateUserSettings(user.uid, settings);
      setUser({ ...user, ...settings });
      setTheme(selectedTheme);
      onClose();
    } catch {
      setError('Could not save settings. Try again.');
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <form role="dialog" aria-modal="true" aria-labelledby="settings-heading" onSubmit={(event) => { event.preventDefault(); void save(); }}
        className="flex max-h-[90dvh] w-full max-w-lg flex-col rounded-xl bg-white text-slate-900 shadow-xl dark:bg-slate-900 dark:text-slate-100">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3 dark:border-slate-700">
          <h2 id="settings-heading" className="font-semibold">Settings</h2>
          <button type="button" aria-label="Close settings" onClick={onClose} disabled={saving} className="rounded-md p-2 hover:bg-slate-100 dark:hover:bg-slate-800"><X className="h-4 w-4" /></button>
        </div>
        <fieldset disabled={saving} className="min-h-0 space-y-5 overflow-y-auto p-5">
          <div role="group" aria-label="Appearance">
            <p className="mb-2 text-sm font-semibold">Appearance</p>
            <div className="grid grid-cols-2 gap-2">
              {([{ value: 'light', name: 'Light', icon: Sun }, { value: 'dark', name: 'Dark', icon: Moon }] as const).map(({ value, name, icon: Icon }) => (
                <button key={value} type="button" aria-pressed={selectedTheme === value} onClick={() => { setSelectedTheme(value); setTheme(value); }}
                  className="flex items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm aria-pressed:border-primary-500 aria-pressed:bg-primary-50 dark:border-slate-700 dark:aria-pressed:bg-primary-950">
                  <Icon aria-hidden="true" className="h-4 w-4" /> {name}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label htmlFor="openai-key" className="mb-2 block text-sm font-semibold">OpenAI API key</label>
            <input id="openai-key" type="password" autoComplete="off" value={apiKey} onChange={(event) => setApiKey(event.target.value)}
              placeholder="sk-…" className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950" />
            <p className="mt-2 text-xs text-slate-600 dark:text-slate-300">
              AI requests use your <a className="underline" href="https://platform.openai.com/api-keys" target="_blank" rel="noopener noreferrer">OpenAI API account</a> and its billing.
            </p>
          </div>
          <div role="radiogroup" aria-label="AI model">
            <p className="mb-2 text-sm font-semibold">AI model</p>
            <div className="space-y-2">
              {models.map(({ id, name, description }) => (
                <label key={id} className="flex cursor-pointer items-start gap-3 rounded-lg border border-slate-200 p-3 has-[:checked]:border-primary-500 has-[:checked]:bg-primary-50 dark:border-slate-700 dark:has-[:checked]:bg-primary-950">
                  <input type="radio" name="model" value={id} checked={model === id} onChange={() => setModel(id)} className="mt-1 accent-primary-600" />
                  <span className="min-w-0 text-sm"><span className="block break-words font-medium">{name}</span><span className="text-xs text-slate-600 dark:text-slate-300">{description}</span></span>
                </label>
              ))}
            </div>
          </div>
          {error && <p role="alert" className="text-sm text-red-700 dark:text-red-300">{error}</p>}
        </fieldset>
        <div className="flex justify-end gap-2 border-t border-slate-200 px-5 py-3 dark:border-slate-700">
          <button type="button" onClick={onClose} disabled={saving} className="rounded-md px-3 py-2 text-sm hover:bg-slate-100 dark:hover:bg-slate-800">Cancel</button>
          <button type="submit" disabled={saving} className="rounded-md bg-primary-700 px-3 py-2 text-sm font-medium text-white hover:bg-primary-800 disabled:opacity-50">{saving ? 'Saving…' : 'Save Settings'}</button>
        </div>
      </form>
    </div>
  );
}
