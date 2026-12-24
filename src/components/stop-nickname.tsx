import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { useI18n } from '@/i18n';
import { useStopNames } from '@/lib/stop-names';

import { Button } from './button';
import { SearchField } from './search-field';
import { Txt } from './text';

/** Form to give a stop the user's own name. */
export function StopNickname({ name, onDone }: { name: string; onDone: () => void }) {
  const { t } = useI18n();
  const { nicknameOf, rename } = useStopNames();
  const [text, setText] = useState(nicknameOf(name) ?? '');
  const save = (value: string) => {
    rename(name, value);
    onDone();
  };
  return (
    <View style={styles.form}>
      <SearchField
        label={t.nickname}
        placeholder={t.nicknameExample}
        value={text}
        onChangeText={setText}
        onSubmitEditing={() => save(text)}
        returnKeyType="done"
        maxLength={30}
        autoFocus
      />
      <Txt size="small" muted>
        {t.nicknameHelp}
      </Txt>
      <Button label={t.saveNickname} onPress={() => save(text)} />
      {nicknameOf(name) ? <Button label={t.removeNickname} kind="outline" onPress={() => save('')} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({ form: { gap: Spacing.sm } });
