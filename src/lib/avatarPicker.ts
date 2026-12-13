// Pick a profile picture from the photo library, crop it square, shrink it to
// 512x512 JPEG (re-encoding also drops the photo's location and other EXIF
// data), and upload it. The server accepts 1 MB at most; this is ~50-150 KB.
import * as ImagePicker from 'expo-image-picker';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { useAccount } from '@/server/account';

const SIZE = 512;

/** Returns false if the person cancelled. Throws on upload errors. */
export async function pickAndUploadAvatar(): Promise<boolean> {
  const picked = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 1 });
  if (picked.canceled || !picked.assets?.length) return false;
  const a = picked.assets[0];
  const ctx = ImageManipulator.manipulate(a.uri);
  // The crop screen gives a square on iOS and Android; web (and some Android
  // galleries) may not, so take the centre square ourselves.
  if (a.width && a.height && a.width !== a.height) {
    const side = Math.min(a.width, a.height);
    ctx.crop({ originX: Math.floor((a.width - side) / 2), originY: Math.floor((a.height - side) / 2), width: side, height: side });
  }
  ctx.resize({ width: SIZE, height: SIZE });
  const img = await ctx.renderAsync();
  const out = await img.saveAsync({ format: SaveFormat.JPEG, compress: 0.8, base64: true });
  if (!out.base64) throw new Error("Couldn't read the picture");
  await useAccount.getState().setAvatar(out.base64);
  return true;
}
