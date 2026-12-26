import Svg, { Circle, Path } from 'react-native-svg';

/** Line icons, drawn on a 24 x 24 grid with a stroke of 2, taken from the design. */
const icons = {
  home: { d: 'M4 11l8-7 8 7v9h-5.5v-5.5h-5V20H4z' },
  check: { d: 'M5 12.5l4.5 4.5L19 7' },
  undo: { d: 'M8 5L4 9l4 4M4 9h10a5.5 5.5 0 0 1 0 11H8' },
  received: { d: 'M12 4v13M6 11l6 6 6-6M5 21h14' },
  send: { d: 'M4 12L20.5 4 15 20.5l-3.5-7z' },
  route: {
    d: 'M8.5 19H16a3.5 3.5 0 0 0 0-7H8a3.5 3.5 0 0 1 0-7h7.5',
    circles: [[6, 19, 2.5], [18, 5, 2.5]],
  },
  plus: { d: 'M12 5v14M5 12h14' },
  minus: { d: 'M5 12h14' },
  pencil: { d: 'M4 20l1-4.5L16 4.5l3.5 3.5L8.5 19zM13.5 7l3.5 3.5' },
  customers: {
    d: 'M2.5 20a6.5 6.5 0 0 1 13 0M16 4.8a3.5 3.5 0 0 1 0 6.4M18 14.2a6.5 6.5 0 0 1 3.5 5.8',
    circles: [[9, 8, 3.5]],
  },
  items: { d: 'M12 3l8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9' },
  addCustomer: { d: 'M3 20a6.5 6.5 0 0 1 13 0M19 7v6M16 10h6', circles: [[9.5, 8, 3.5]] },
  clock: { d: 'M12 7v5l3.5 2', circles: [[12, 12, 8.5]] },
  cart: { d: 'M3 4h2.5l2 11h10.5l2-8H6.5', circles: [[9, 19, 1.5], [16.5, 19, 1.5]] },
  cartAdd: {
    d: 'M3 4h2.5l2 11h10.5l1-4M6.5 8H11M16 3v6M13 6h6',
    circles: [[9, 19, 1.5], [16.5, 19, 1.5]],
  },
  warning: { d: 'M12 4l9 16H3zM12 10.5v4M12 17.2v.1' },
  phone: {
    d: 'M5 4h4l1.8 4.5-2.3 1.6a11 11 0 0 0 5.4 5.4l1.6-2.3L20 15v4a1.5 1.5 0 0 1-1.6 1.5A15.5 15.5 0 0 1 3.5 5.6 1.5 1.5 0 0 1 5 4z',
  },
  search: { d: 'M16 16l4.5 4.5', circles: [[11, 11, 6.5]] },
  close: { d: 'M6 6l12 12M18 6L6 18' },
  back: { d: 'M15 5l-7 7 7 7' },
  chevron: { d: 'M9 5l7 7-7 7' },
  person: { d: 'M4.5 20a7.5 7.5 0 0 1 15 0', circles: [[12, 8, 4]] },
  pin: { d: 'M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z', circles: [[12, 9.5, 2.5]] },
  chat: { d: 'M4 20l1.3-4A8 8 0 1 1 8 18.7zM9 10.5h6M9 13.5h4' },
  directions: { d: 'M4 11l16-7-7 16-2-7z' },
  document: { d: 'M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h6' },
  tag: { d: 'M3 12V4h8l10 10-8 8z', circles: [[7.5, 7.5, 1.5]] },
  calendar: { d: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4' },
  trend: { d: 'M3 17l6-6 4 4 8-8M15 7h6v6' },
  truck: { d: 'M3 6h11v10H3zM14 10h4l3 3v3h-7', circles: [[7, 18, 2], [17, 18, 2]] },
  coins: { d: 'M4 7c0-1.7 3.6-3 8-3s8 1.3 8 3-3.6 3-8 3-8-1.3-8-3zM4 7v5c0 1.7 3.6 3 8 3s8-1.3 8-3V7M4 12v5c0 1.7 3.6 3 8 3s8-1.3 8-3v-5' },
  signOut: { d: 'M14 4h5v16h-5M10 8l-4 4 4 4M6 12h10' },
  bell: { d: 'M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15zM10 20.5a2.2 2.2 0 0 0 4 0' },
  target: { d: 'M12 12h.01', circles: [[12, 12, 8.5], [12, 12, 4.5]] },
  bars: { d: 'M5 20V12M10 20V6M15 20v-9M20 20V9' },
  checklist: { d: 'M9 6h11M9 12h11M9 18h11M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2' },
  grid: { d: 'M4 4h6.5v6.5H4zM13.5 4H20v6.5h-6.5zM4 13.5h6.5V20H4zM13.5 13.5H20V20h-6.5z' },
  trophy: { d: 'M8 4h8v6a4 4 0 0 1-8 0zM8 6H4.5a3 3 0 0 0 3.5 4M16 6h3.5a3 3 0 0 1-3.5 4M12 14v3M8.5 20h7M10 17h4' },
  gift: { d: 'M4 9h16v4H4zM5.5 13H18.5v7h-13zM12 9v11M12 9S10.5 4.5 8 5.5 9.5 9 12 9zM12 9s1.5-4.5 4-3.5S14.5 9 12 9z' },
  chart: { d: 'M4 4v16h16M8 15l3.5-4 3 2.5L19 8' },
  sliders: { d: 'M4 7h10M18 7h2M4 17h4M12 17h8', circles: [[16, 7, 2], [10, 17, 2]] },
  help: { d: 'M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6v.6M12 17v.1', circles: [[12, 12, 9]] },
  retry: { d: 'M20 5v5h-5M4 19v-5h5M19 10a7.5 7.5 0 0 0-13.5-2M5 14a7.5 7.5 0 0 0 13.5 2' },
  offline: {
    d: 'M4 4l16 16M5 12a10 10 0 0 1 4-2.3M8.5 15.5a5 5 0 0 1 7 0M2.5 8.5a14 14 0 0 1 4-2.5M11 5.5A14 14 0 0 1 21.5 8.5M12 19v.1',
  },
} satisfies Record<string, { d: string; circles?: number[][] }>;

export type IconName = keyof typeof icons;

type Props = { name: IconName; size?: number; color: string };

export function Icon({ name, size = 24, color }: Props) {
  const icon: { d: string; circles?: number[][] } = icons[name];
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {icon.circles?.map(([cx, cy, r]) => (
        <Circle key={`${cx},${cy},${r}`} cx={cx} cy={cy} r={r} />
      ))}
      <Path d={icon.d} />
    </Svg>
  );
}
