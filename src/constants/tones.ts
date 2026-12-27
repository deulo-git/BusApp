/** The alarm tones: made by scripts/alarm-tones.py, all but the first. Each file must be in app.json too, for notifications. */
export const TONES = {
  classic: { file: 'alarm.wav', source: require('../../assets/sounds/alarm.wav') as number },
  bell: { file: 'alarm_bell.wav', source: require('../../assets/sounds/alarm_bell.wav') as number },
  digital: { file: 'alarm_digital.wav', source: require('../../assets/sounds/alarm_digital.wav') as number },
  soft: { file: 'alarm_soft.wav', source: require('../../assets/sounds/alarm_soft.wav') as number },
  melody: { file: 'alarm_melody.wav', source: require('../../assets/sounds/alarm_melody.wav') as number },
} as const;

export type Tone = keyof typeof TONES;
export const TONE_NAMES = Object.keys(TONES) as Tone[];
