const MAX_PROFILE_PHOTO_BYTES = 2 * 1024 * 1024;
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

export function isValidProfilePhoto(dataUrl) {
  if (typeof dataUrl !== 'string') return false;
  const match = /^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(dataUrl);
  if (!match) return false;

  const [, format, encoded] = match;
  const image = Buffer.from(encoded, 'base64');
  if (!image.length || image.length > MAX_PROFILE_PHOTO_BYTES || image.toString('base64') !== encoded) return false;

  if (format === 'png') {
    return image.length >= 8 && image.subarray(0, PNG_SIGNATURE.length).equals(PNG_SIGNATURE);
  }
  if (format === 'jpeg') {
    return image.length >= 4
      && image[0] === 0xff
      && image[1] === 0xd8
      && image[image.length - 2] === 0xff
      && image[image.length - 1] === 0xd9;
  }
  return image.length >= 12
    && image.toString('ascii', 0, 4) === 'RIFF'
    && image.toString('ascii', 8, 12) === 'WEBP';
}
