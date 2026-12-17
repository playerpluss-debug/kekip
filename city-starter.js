// Legacy portrait data remains necessary for profiles and the city socket.
module.exports = function starter(character) {
  const c = require('./wardrobe').collection(character);
  const items = { av_ear: null, av_wrist: null };
  if (character === 'golge') Object.assign(items, { av_glasses: null, av_neck: null });
  for (const slot of ['av_hair', 'av_eye', 'av_brow', 'av_expression', 'av_top', 'av_bottom', 'av_shoes']) {
    items[slot] = c.items.find((i) => i.slot === slot && i.onboardingEligible && !i.chestOnly).id;
  }
  return { items, hairColor: c.colors.hair[0].key, eyeColor: c.colors.eye[0].key, expressionBrows: true };
};
