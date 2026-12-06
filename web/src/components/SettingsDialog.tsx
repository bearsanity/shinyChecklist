import { useT } from '../i18n';
import { useSettings, type Theme } from '../state/settings';
import { Dialog } from './Dialog';

export function SettingsDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const t = useT();
  const s = useSettings();
  return (
    <Dialog open={open} onClose={onClose} title={t('settings.title')}>
      <div className="stack">
        <label className="row">
          <span>
            {t('settings.tileSize')} <span className="muted">{s.tileSize}px</span>
          </span>
          <input
            type="range"
            min={64}
            max={144}
            step={8}
            value={s.tileSize}
            onChange={(e) => s.set({ tileSize: Number(e.target.value) })}
          />
        </label>
        <label className="check">
          <input type="checkbox" checked={s.showName} onChange={(e) => s.set({ showName: e.target.checked })} />
          {t('settings.showName')}
        </label>
        <label className="check">
          <input type="checkbox" checked={s.showSuffix} onChange={(e) => s.set({ showSuffix: e.target.checked })} />
          {t('settings.showSuffix')}
        </label>
        <fieldset className="row" style={{ border: 'none', padding: 0, margin: 0 }}>
          <legend>{t('settings.theme')}</legend>
          {(['system', 'light', 'dark'] as Theme[]).map((th) => (
            <label className="check" key={th}>
              <input type="radio" name="theme" checked={s.theme === th} onChange={() => s.set({ theme: th })} />
              {t(`settings.theme.${th}` as 'settings.theme.system')}
            </label>
          ))}
        </fieldset>
      </div>
    </Dialog>
  );
}
