/** Disjoint rectangles outside the centred room/equipment intersection, in cm. */
export function overflowRegions(
  roomWidth: number,
  roomDepth: number,
  width: number,
  depth: number,
) {
  const x = (roomWidth - width) / 2,
    y = (roomDepth - depth) / 2,
    midX = Math.max(0, x),
    midWidth = Math.min(roomWidth, x + width) - midX;
  const regions: { x: number; y: number; width: number; depth: number }[] = [];
  if (x < 0) regions.push({ x, y, width: -x, depth });
  if (x + width > roomWidth)
    regions.push({ x: roomWidth, y, width: x + width - roomWidth, depth });
  if (y < 0) regions.push({ x: midX, y, width: midWidth, depth: -y });
  if (y + depth > roomDepth)
    regions.push({
      x: midX,
      y: roomDepth,
      width: midWidth,
      depth: y + depth - roomDepth,
    });
  return regions;
}
