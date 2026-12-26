/** Design rules from Style.dc.html. Screens use these names, never raw values. */

export const colors = {
  /** Tap or selected */
  blue: '#1447E6',
  /** Second button, selected filter, initials */
  lightBlue: '#E9EFFE',
  /** Picture circle on an empty view */
  paleBlue: '#DDE6FD',
  /** Main text */
  black: '#0A0A0A',
  /** Extra detail */
  grey: '#5B6272',
  /** Screen background */
  mist: '#F2F4F8',
  mistClear: 'rgba(242,244,248,0)',
  white: '#FFFFFF',
  /** Needs attention */
  orange: '#A33A00',
  lightOrange: '#FFEEE2',
  /** Paid or fine */
  green: '#0B7347',
  lightGreen: '#E0F4EA',
  /** Line between rows in a card */
  rowLine: '#E9EDF4',
  /** Line above the bottom menu */
  menuLine: '#E3E8F1',
  /** Short line between groups of filters */
  divider: '#D3DAE6',
  /** Outline of a form field */
  fieldLine: '#C9D1DF',
  /** Grey blocks shown while loading */
  bone: '#DFE4ED',
  /** Chart bars that are not selected */
  barLight: '#B9CBFA',
  /** Overdue part of the credit bar */
  overdueBar: '#E8762C',
  /** Big mark on the blue opening screen */
  blueShade: '#2A58EC',
} as const;

/** Each weight of Plus Jakarta Sans is its own font file on a phone. */
export const fonts = {
  medium: 'PlusJakartaSans_500Medium',
  semibold: 'PlusJakartaSans_600SemiBold',
  bold: 'PlusJakartaSans_700Bold',
} as const;

export const type = {
  /** 28 bold: titles and totals */
  title: { fontFamily: fonts.bold, fontSize: 28, lineHeight: 32.2, letterSpacing: -0.56 },
  /** 20 bold: customer name on its own page */
  heading: { fontFamily: fonts.bold, fontSize: 20, lineHeight: 24, letterSpacing: -0.2 },
  /** 16 semibold: row name */
  row: { fontFamily: fonts.semibold, fontSize: 16, lineHeight: 20 },
  /** 16 bold: main and second buttons */
  button: { fontFamily: fonts.bold, fontSize: 16, lineHeight: 20.8 },
  /** 16 medium: message text */
  body: { fontFamily: fonts.medium, fontSize: 16, lineHeight: 20.8 },
  /** 14 medium: detail */
  detail: { fontFamily: fonts.medium, fontSize: 14, lineHeight: 18.2 },
  /** 14 semibold: overdue amount, notices, initials */
  detailStrong: { fontFamily: fonts.semibold, fontSize: 14, lineHeight: 18.2 },
  /** 14 bold: filters and text buttons */
  control: { fontFamily: fonts.bold, fontSize: 14, lineHeight: 18.2 },
  /** 12: bottom menu and field labels */
  label: { fontFamily: fonts.semibold, fontSize: 12, lineHeight: 15.6 },
  labelStrong: { fontFamily: fonts.bold, fontSize: 12, lineHeight: 15.6 },
} as const;

export const space = {
  xs: 4,
  sm: 8,
  md: 12,
  /** Gap between blocks on a screen */
  lg: 14,
  /** Screen side margin */
  xl: 16,
  xxl: 32,
} as const;

export const radius = {
  logo: 14,
  field: 18,
  card: 24,
  /** Fully round ends */
  round: 999,
} as const;

export const size = {
  /** Smallest thing a thumb should have to hit */
  touch: 44,
  button: 52,
  field: 64,
  menu: 72,
  /** Space above a screen title, including the status bar */
  screenTop: 56,
  /** Keeps lists readable on an iPad */
  maxContent: 640,
} as const;

export const shadows = {
  floating: '0 4px 14px rgba(20,32,64,0.16)',
} as const;
