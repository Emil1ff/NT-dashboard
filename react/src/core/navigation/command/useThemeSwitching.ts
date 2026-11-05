import { useRegisterActions } from 'kbar';
import { useTheme } from '@shared/components/themes/ThemeProvider';
import { useThemeConfig } from '@shared/components/themes/ActiveTheme';
import { THEMES } from '@shared/components/themes/themeConfig';
import { useI18n } from '@core/i18n/I18nProvider';

const useThemeSwitching = () => {
  const { theme, setTheme } = useTheme();
  const { activeTheme, setActiveTheme } = useThemeConfig();
  const { locale, t } = useI18n();

  const toggleDarkLight = () => {
    setTheme(theme === 'light' ? 'dark' : 'light');
  };

  const cycleTheme = () => {
    const currentIndex = THEMES.findIndex((t) => t.value === activeTheme);
    const nextIndex = (currentIndex + 1) % THEMES.length;
    setActiveTheme(THEMES[nextIndex].value);
  };

  const themeActions = [
    {
      id: 'cycleTheme',
      name: t('command.switchTheme'),
      shortcut: ['t', 't'],
      section: t('command.theme'),
      perform: cycleTheme
    },
    {
      id: 'toggleDarkLight',
      name: t('command.toggleThemeMode'),
      shortcut: ['d', 'd'],
      section: t('command.theme'),
      perform: toggleDarkLight
    },
    {
      id: 'setLightTheme',
      name: t('command.setLightTheme'),
      section: t('command.theme'),
      perform: () => setTheme('light')
    },
    {
      id: 'setDarkTheme',
      name: t('command.setDarkTheme'),
      section: t('command.theme'),
      perform: () => setTheme('dark')
    }
  ];

  useRegisterActions(themeActions, [activeTheme, locale, theme]);
};

export default useThemeSwitching;
