import { type ComponentRef, useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, type TextInput, View } from 'react-native';

import { Spacing, useTheme } from '@/constants/theme';
import { useI18n } from '@/i18n';

import { Button, IconButton } from './button';
import { SearchField } from './search-field';
import { Txt } from './text';

type Props = { title: string; /** What gets the name. */ of: string; example: string; value?: string; onSave: (value: string) => void; onClose: () => void };

function Form({ title, of, example, value, onSave, onClose }: Props) {
  const theme = useTheme();
  const { t } = useI18n();
  const [text, setText] = useState(value ?? '');
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  useEffect(() => {
    // Android only opens the keyboard once the window is in front.
    const timer = setTimeout(() => input.current?.focus(), Platform.OS === 'android' ? 150 : 0);
    return () => clearTimeout(timer);
  }, []);
  const save = (name: string) => {
    onSave(name);
    onClose();
  };
  return (
    <View style={[styles.card, { backgroundColor: theme.background }]}>
      <View style={styles.top}>
        <View style={styles.texts}>
          <Txt size="heading" weight="semibold" accessibilityRole="header">
            {title}
          </Txt>
          <Txt size="small" muted>
            {of}
          </Txt>
        </View>
        <IconButton name="close" label={t.close} onPress={onClose} />
      </View>
      <SearchField ref={input} label={title} placeholder={example} value={text} onChangeText={setText} onSubmitEditing={() => save(text)} returnKeyType="done" maxLength={30} />
      <Button label={t.saveNickname} onPress={() => save(text)} />
      {value ? <Button label={t.removeNickname} kind="outline" onPress={() => save('')} /> : null}
    </View>
  );
}

/** A small window to give a stop or a trip the user's own name, with the keyboard ready. Saving it empty takes the name away. */
export function NicknameDialog({ open, ...form }: Props & { open: boolean }) {
  const { t } = useI18n();
  return (
    <Modal visible={open} transparent animationType="fade" onRequestClose={form.onClose} supportedOrientations={['portrait', 'landscape']}>
      <KeyboardAvoidingView behavior="padding" style={styles.screen}>
        <Pressable style={styles.shade} onPress={form.onClose} accessibilityRole="button" accessibilityLabel={t.close} />
        <Form {...form} />
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, justifyContent: 'center', paddingHorizontal: Spacing.lg },
  shade: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(0,0,0,0.6)' },
  card: { width: '100%', maxWidth: 420, alignSelf: 'center', borderRadius: 20, padding: Spacing.lg, gap: Spacing.md },
  top: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.sm },
  texts: { flex: 1, gap: 2 },
});
