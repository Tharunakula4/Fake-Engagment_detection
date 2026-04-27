import React from 'react';
import { View } from 'react-native';

type Props = { color: string; size: number };

/** Bar chart — Creator Dashboard (shows analytics / authenticity score) */
export const ChartIcon = ({ color, size }: Props) => {
  const w = Math.round(size * 0.22);
  return (
    <View style={{ width: size, height: size, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' }}>
      <View style={{ width: w, height: size * 0.42, backgroundColor: color, borderRadius: 2 }} />
      <View style={{ width: w, height: size * 0.65, backgroundColor: color, borderRadius: 2 }} />
      <View style={{ width: w, height: size * 0.88, backgroundColor: color, borderRadius: 2 }} />
    </View>
  );
};

/** Envelope — Deals tab (incoming / outgoing deal requests) */
export const EnvelopeIcon = ({ color, size }: Props) => {
  const h = Math.round(size * 0.68);
  return (
    <View style={{ width: size, height: h, borderWidth: 2, borderColor: color, borderRadius: 3, overflow: 'hidden', justifyContent: 'flex-start' }}>
      {/* V-flap drawn with two diagonal borders */}
      <View style={{ flexDirection: 'row' }}>
        <View style={{ flex: 1, height: h * 0.5, borderRightWidth: 2, borderBottomWidth: 0, borderColor: color, borderBottomRightRadius: 0, transform: [{ skewY: '25deg' }] }} />
        <View style={{ flex: 1, height: h * 0.5, borderLeftWidth: 2, borderColor: color, transform: [{ skewY: '-25deg' }] }} />
      </View>
    </View>
  );
};

/** Magnifying glass — Vendor Browse (search creators) */
export const SearchIcon = ({ color, size }: Props) => {
  const circle = Math.round(size * 0.62);
  const handleLen = Math.round(size * 0.36);
  return (
    <View style={{ width: size, height: size }}>
      {/* Circle lens */}
      <View style={{
        width: circle, height: circle,
        borderRadius: circle / 2,
        borderWidth: 2.5, borderColor: color,
        position: 'absolute', top: 0, left: 0,
      }} />
      {/* Handle */}
      <View style={{
        width: 2.5, height: handleLen,
        backgroundColor: color, borderRadius: 2,
        position: 'absolute', bottom: 0, right: 2,
        transform: [{ rotate: '-45deg' }],
      }} />
    </View>
  );
};

/** Bookmark — Vendor Saved creators */
export const BookmarkIcon = ({ color, size }: Props) => {
  const w = Math.round(size * 0.62);
  const h = Math.round(size * 0.88);
  const notchH = Math.round(size * 0.28);
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'flex-start' }}>
      {/* Rectangular body */}
      <View style={{ width: w, height: h, borderWidth: 2.5, borderColor: color, borderRadius: 3, overflow: 'hidden', position: 'absolute', top: 0 }}>
        {/* V-notch at bottom via two triangles */}
        <View style={{ position: 'absolute', bottom: 0, left: 0, right: 0, flexDirection: 'row' }}>
          <View style={{ flex: 1, height: notchH, borderRightWidth: w / 2, borderTopWidth: notchH, borderRightColor: 'transparent', borderTopColor: color }} />
          <View style={{ flex: 1, height: notchH, borderLeftWidth: w / 2, borderTopWidth: notchH, borderLeftColor: 'transparent', borderTopColor: color }} />
        </View>
      </View>
    </View>
  );
};

/** Paper plane — Vendor Deals (sent proposals) */
export const SendIcon = ({ color, size }: Props) => (
  <View style={{ width: size, height: size, justifyContent: 'center', alignItems: 'center' }}>
    {/* Triangle body pointing right */}
    <View style={{
      width: 0, height: 0,
      borderTopWidth: size * 0.42,
      borderBottomWidth: size * 0.42,
      borderLeftWidth: size * 0.82,
      borderTopColor: 'transparent',
      borderBottomColor: 'transparent',
      borderLeftColor: color,
    }} />
  </View>
);
