import { Platform } from 'react-native'
import { Directory, File } from 'expo-file-system'
import * as Sharing from 'expo-sharing'

export type SaveFileResult = 'saved' | 'shared' | 'cancelled'

/**
 * Đưa tệp đã tải vào cache của app ra ngoài cho người dùng giữ.
 * Android: bảng chia sẻ thường không có mục "lưu vào máy", nên mở trình chọn thư mục
 * (Storage Access Framework) rồi ghi tệp vào đó. iOS: bảng chia sẻ có sẵn "Lưu vào Tệp".
 */
export async function saveFileToDevice(
  uri: string,
  filename: string,
  mimeType: string,
  dialogTitle: string
): Promise<SaveFileResult> {
  if (Platform.OS === 'android') {
    let directory: Directory
    try {
      directory = await Directory.pickDirectoryAsync()
    } catch {
      return 'cancelled'
    }
    const target = directory.createFile(filename, mimeType)
    target.write(await new File(uri).bytes())
    return 'saved'
  }
  if (!(await Sharing.isAvailableAsync())) return 'cancelled'
  await Sharing.shareAsync(uri, { mimeType, dialogTitle })
  return 'shared'
}

/** Câu báo kết quả cho người dùng. */
export function describeSaveResult(
  result: SaveFileResult,
  filename: string
): string {
  if (result === 'saved') return `Đã lưu ${filename} vào máy.`
  if (result === 'shared') return `Đã tải ${filename}.`
  return 'Chưa lưu tệp: bạn đã hủy chọn thư mục.'
}
