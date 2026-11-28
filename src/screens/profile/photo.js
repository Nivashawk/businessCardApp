// Profile photo rules from /api/profile/photo: JPEG, PNG or WebP, max 5 MB.

export const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
const ALLOWED = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

export const PICKER_OPTIONS = {
  width: 800,
  height: 800,
  cropping: true,
  cropperCircleOverlay: true,
  mediaType: 'photo',
  includeBase64: true,
  compressImageQuality: 0.8,
  forceJpg: true,
};

/** Size of the decoded bytes of a base64 string. */
export const base64Bytes = b64 => {
  const s = String(b64 || '');
  const padding = s.endsWith('==') ? 2 : s.endsWith('=') ? 1 : 0;
  return Math.floor((s.length * 3) / 4) - padding;
};

/** @returns {string|null} a message when the photo can't be sent */
export const checkPhoto = image => {
  if (!image?.data) {
    return 'Please choose a photo.';
  }
  if (image.mime && !ALLOWED.includes(String(image.mime).toLowerCase())) {
    return 'The photo must be a JPEG, PNG or WebP image.';
  }
  if (base64Bytes(image.data) > MAX_PHOTO_BYTES) {
    return 'The photo is larger than 5 MB.';
  }
  return null;
};
