import React, {useState} from 'react';
import {View} from 'react-native';
import Svg, {Circle, Path, Polyline, Text as SvgText} from 'react-native-svg';
import {useTheme} from '~/layout/ThemeProvider';

export interface PieSlice {
  value: number;
  color: string;
  label: string;
}

const W = 360;
const H = 236;
const CX = W / 2;
const CY = H / 2;
const R = 68;

const pt = (a: number, r: number): [number, number] => [
  CX + r * Math.cos(a),
  CY + r * Math.sin(a),
];

/** Pie with outside name + percent labels joined by leader lines; small slices are de-overlapped. */
export function PieChart({slices}: {slices: PieSlice[]}): React.JSX.Element {
  const t = useTheme();
  const [boxW, setBoxW] = useState(0);
  // Drawing is in a fixed 360-wide space and scaled to the container, so label fonts grow
  // and shrink with the screen; capped so the chart stays compact on wide screens.
  const width = Math.min(boxW, 340);
  const labelSize = Math.max(11, Math.min(14, (width / W) * 13));
  const total = slices.reduce((s, x) => s + x.value, 0);
  let acc = -Math.PI / 2;
  const items = slices.map(s => {
    const frac = total ? s.value / total : 0;
    const a0 = acc;
    acc += frac * 2 * Math.PI;
    return {...s, frac, a0, a1: acc, mid: (a0 + acc) / 2};
  });

  // label placement: right/left columns, spread vertically so labels don't collide
  const place = (side: 'r' | 'l') => {
    const list = items
      .filter(i => (Math.cos(i.mid) >= 0 ? 'r' : 'l') === side)
      .map(i => ({i, y: CY + (R + 26) * Math.sin(i.mid)}))
      .sort((a, b) => a.y - b.y);
    const gap = 36;
    for (let k = 1; k < list.length; k++) {
      if (list[k].y - list[k - 1].y < gap) {
        list[k].y = list[k - 1].y + gap;
      }
    }
    const over = (list[list.length - 1]?.y ?? 0) - (H - 24);
    if (over > 0) {
      list.forEach(l => (l.y -= over));
    }
    return list;
  };
  const labels = [...place('r'), ...place('l')];
  const yOf = new Map(labels.map(l => [l.i, l.y]));

  return (
    <View
      style={{alignSelf: 'stretch', alignItems: 'center'}}
      onLayout={e => setBoxW(e.nativeEvent.layout.width)}>
      {boxW > 0 ? (
        <Svg width={width} height={(width / W) * H} viewBox={`0 0 ${W} ${H}`}>
          {items.length === 1 ? (
            <Circle cx={CX} cy={CY} r={R} fill={items[0].color} />
          ) : (
            items.map((s, k) => {
              if (s.frac <= 0) {
                return null;
              }
              const [x0, y0] = pt(s.a0, R);
              const [x1, y1] = pt(s.a1, R);
              const large = s.frac > 0.5 ? 1 : 0;
              return (
                <Path
                  key={k}
                  d={`M${CX} ${CY}L${x0} ${y0}A${R} ${R} 0 ${large} 1 ${x1} ${y1}Z`}
                  fill={s.color}
                  stroke={t.colors.bg}
                  strokeWidth={1.5}
                />
              );
            })
          )}
          {items.map((s, k) => {
            if (s.frac <= 0) {
              return null;
            }
            const right = Math.cos(s.mid) >= 0;
            const [ex, ey] = pt(s.mid, R);
            const ly = yOf.get(s) ?? ey;
            const lx = right ? CX + R + 20 : CX - R - 20;
            const [mx, my] = pt(s.mid, R + 12);
            const pct = s.frac * 100;
            return (
              <React.Fragment key={`l${k}`}>
                <Polyline
                  points={`${ex},${ey} ${mx},${my} ${lx},${ly}`}
                  fill="none"
                  stroke={s.color}
                  strokeWidth={1.2}
                />
                <SvgText
                  x={lx + (right ? 4 : -4)}
                  y={ly - 2}
                  textAnchor={right ? 'start' : 'end'}
                  fill={t.colors.ink}
                  fontSize={labelSize / Math.max(width / W, 0.01)}
                  fontWeight="700">
                  {s.label.length > 11 ? `${s.label.slice(0, 10)}…` : s.label}
                </SvgText>
                <SvgText
                  x={lx + (right ? 4 : -4)}
                  y={ly + 13}
                  textAnchor={right ? 'start' : 'end'}
                  fill={t.colors.ink2}
                  fontSize={(labelSize - 1) / Math.max(width / W, 0.01)}>
                  {pct < 0.1 ? '<0.1' : pct.toFixed(1)} %
                </SvgText>
              </React.Fragment>
            );
          })}
        </Svg>
      ) : null}
    </View>
  );
}
