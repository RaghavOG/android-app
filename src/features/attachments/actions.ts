import * as DocumentPicker from 'expo-document-picker';
import { Directory, File, Paths } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import * as Sharing from 'expo-sharing';
import { Linking } from 'react-native';

import { authHeaders } from '@/features/cloud/backup';
import type { Attachment } from '@/features/tasks/types';
import { api } from '@/lib/api';
import { createId } from '@/lib/id';

export const MAX_UPLOAD_BYTES = 4_000_000;

/** Picker results live in the cache, which the system may empty, so keep our own copy. */
async function keep(uri: string, name: string) {
  const folder = new Directory(Paths.document, 'attachments');
  folder.create({ idempotent: true, intermediates: true });
  const target = new File(folder, `${createId()}-${name.replace(/[^\w.-]+/g, '_')}`);
  await new File(uri).copy(target);
  return target.uri;
}

async function fromImage(result: ImagePicker.ImagePickerResult): Promise<Attachment | null> {
  if (result.canceled) return null;
  const asset = result.assets[0];
  const name = asset.fileName ?? `photo-${Date.now()}.jpg`;
  return { id: createId(), kind: 'photo', name, mimeType: asset.mimeType ?? 'image/jpeg', uri: await keep(asset.uri, name) };
}

export async function takePhoto() {
  if (!(await ImagePicker.requestCameraPermissionsAsync()).granted) {
    throw new Error('Allow camera access for NEXUS in system settings.');
  }
  return fromImage(await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.5 }));
}

export async function pickPhoto() {
  return fromImage(await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.5 }));
}

export async function pickFile(): Promise<Attachment | null> {
  const result = await DocumentPicker.getDocumentAsync({ copyToCacheDirectory: true });
  if (result.canceled) return null;
  const { uri, name, mimeType } = result.assets[0];
  return { id: createId(), kind: 'file', name, mimeType, uri: await keep(uri, name) };
}

export async function currentLocation(): Promise<Attachment> {
  if (!(await Location.requestForegroundPermissionsAsync()).granted) {
    throw new Error('Allow location access for NEXUS in system settings.');
  }
  const { coords } = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
  const { latitude, longitude } = coords;
  // Reverse geocoding needs a network connection; the coordinates are enough without it.
  const [place] = await Location.reverseGeocodeAsync({ latitude, longitude }).catch(() => []);
  const label = [place?.name, place?.city].filter(Boolean).join(', ');
  return { id: createId(), kind: 'location', name: label || `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`, latitude, longitude };
}

export async function upload(item: Attachment) {
  const file = new File(item.uri!);
  if (file.size > MAX_UPLOAD_BYTES) throw new Error('Files over 4 MB cannot be uploaded.');
  const { id } = await api<{ id: string }>('/api/files', {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify({ name: item.name, mimeType: item.mimeType, data: await file.base64() }),
  });
  return id;
}

/** Opens an attachment, downloading it first if this phone only has the uploaded copy. */
export async function open(item: Attachment) {
  if (item.kind === 'location') {
    await Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${item.latitude},${item.longitude}`);
    return;
  }
  let file = item.uri ? new File(item.uri) : null;
  if (!file?.exists) {
    if (!item.remoteId) throw new Error('This file is not on this phone and was never uploaded.');
    const remote = await api<{ data: string }>(`/api/files?id=${item.remoteId}`, { headers: authHeaders() });
    file = new File(Paths.cache, `${item.id}-${item.name.replace(/[^\w.-]+/g, '_')}`);
    file.create({ overwrite: true });
    file.write(remote.data, { encoding: 'base64' });
  }
  await Sharing.shareAsync(file.uri, { mimeType: item.mimeType });
}

/** Removes the local and uploaded copies. Failures are ignored: the attachment is gone either way. */
export async function discard(item: Attachment) {
  try {
    if (item.uri) new File(item.uri).delete();
    if (item.remoteId) await api(`/api/files?id=${item.remoteId}`, { method: 'DELETE', headers: authHeaders() });
  } catch {}
}
