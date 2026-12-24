import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { useI18n } from '@/i18n';

import { Button } from './button';
import { SearchField } from './search-field';
import { Txt } from './text';

type Props = { label: string; example: string; help: string; value?: string; onSave: (value: string) => void };

/** Form to give a stop or a trip the user's own name. Saving it empty takes the name away. */
export function NicknameForm({ label, example, help, value, onSave }: Props) {
  const { t } = useI18n();
  const [text, setText] = useState(value ?? '');
  return (
    <View style={styles.form}>
      <SearchField label={label} placeholder={example} value={text} onChangeText={setText} onSubmitEditing={() => onSave(text)} returnKeyType="done" maxLength={30} autoFocus />
      <Txt size="small" muted>
        {help}
      </Txt>
      <Button label={t.saveNickname} onPress={() => onSave(text)} />
      {value ? <Button label={t.removeNickname} kind="outline" onPress={() => onSave('')} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({ form: { gap: Spacing.sm } });
