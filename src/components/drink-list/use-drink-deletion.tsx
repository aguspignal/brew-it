import { Host } from '@expo/ui';
// Android-only app: Compose components are safe to use directly.
import { SnackbarHost, type SnackbarHostRef } from '@expo/ui/jetpack-compose';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useRef } from 'react';
import { StyleSheet } from 'react-native';

import { useTheme } from '@/hooks/use-theme';
import { useI18n } from '@/i18n';
import { deleteDrink, type LoggedDrink, restoreDrink } from '@/storage/drinks-repo';

/**
 * Deletes a drink at once and offers Undo in a snackbar, with a close (X) button to dismiss it.
 * Render `snackbar` once at the bottom of the screen; `bottom` lifts it above a FAB.
 */
export function useDrinkDeletion(bottom: number) {
  const db = useSQLiteContext();
  const colors = useTheme();
  const { t } = useI18n();
  const host = useRef<SnackbarHostRef>(null);

  const remove = useCallback(
    async (drink: LoggedDrink) => {
      const show = (message: string) => host.current?.showSnackbar({ message });
      try {
        await deleteDrink(db, drink.id);
      } catch {
        show(t('drinkList.deleteFailed'));
        return;
      }
      const result = await host.current?.showSnackbar({
        message: t('drinkList.deleted'),
        actionLabel: t('drinkList.undo'),
        withDismissAction: true,
        duration: 'long',
      });
      if (result !== 'actionPerformed') return;
      try {
        await restoreDrink(db, drink);
      } catch {
        show(t('drinkList.undoFailed'));
      }
    },
    [db, t],
  );

  const snackbar = (
    <Host matchContents={{ vertical: true }} seedColor={colors.primary} style={[styles.host, { bottom }]}>
      <SnackbarHost ref={host} />
    </Host>
  );

  return { remove, snackbar };
}

const styles = StyleSheet.create({
  host: { position: 'absolute', left: 0, right: 0 },
});
