import { Text, type TextProps } from 'react-native';

import { Fonts, Type, useTheme } from '@/constants/theme';

type Props = TextProps & {
  size?: keyof typeof Type | number;
  weight?: keyof typeof Fonts;
  muted?: boolean;
  color?: string;
};

/** Text in the app typeface and colours. */
export function Txt({ size = 'body', weight = 'regular', muted = false, color, style, ...rest }: Props) {
  const theme = useTheme();
  const fontSize = typeof size === 'number' ? size : Type[size];
  return (
    <Text
      {...rest}
      style={[
        { fontSize, lineHeight: Math.round(fontSize * 1.3), fontFamily: Fonts[weight], color: color ?? (muted ? theme.textSecondary : theme.text) },
        style,
      ]}
    />
  );
}
