import { beforeEach, describe, expect, it, vi } from 'vitest'
import { describeSaveResult, saveFileToDevice } from './save-file'

const platform = vi.hoisted(() => ({ OS: 'android' }))
const fs = vi.hoisted(() => ({
  pickDirectoryAsync: vi.fn(),
  createFile: vi.fn(),
  write: vi.fn(),
  bytes: vi.fn(),
}))
const sharing = vi.hoisted(() => ({
  isAvailableAsync: vi.fn(),
  shareAsync: vi.fn(),
}))

vi.mock('react-native', () => ({ Platform: platform }))
vi.mock('expo-file-system', () => ({
  Directory: { pickDirectoryAsync: fs.pickDirectoryAsync },
  File: vi.fn(function File() {
    return { bytes: fs.bytes }
  }),
}))
vi.mock('expo-sharing', () => sharing)

const BYTES = new Uint8Array([1, 2, 3])
const save = (): ReturnType<typeof saveFileToDevice> =>
  saveFileToDevice('file:///cache/a.pdf', 'a.pdf', 'application/pdf', 'Lưu')

describe('saveFileToDevice', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    fs.bytes.mockResolvedValue(BYTES)
    fs.createFile.mockReturnValue({ write: fs.write })
    fs.pickDirectoryAsync.mockResolvedValue({ createFile: fs.createFile })
    sharing.isAvailableAsync.mockResolvedValue(true)
  })

  it('writes the file into the folder the user picks on Android', async () => {
    platform.OS = 'android'
    await expect(save()).resolves.toBe('saved')
    expect(fs.createFile).toHaveBeenCalledWith('a.pdf', 'application/pdf')
    expect(fs.write).toHaveBeenCalledWith(BYTES)
    expect(sharing.shareAsync).not.toHaveBeenCalled()
  })

  it('reports cancelled when the Android folder picker is dismissed', async () => {
    platform.OS = 'android'
    fs.pickDirectoryAsync.mockRejectedValue(new Error('cancelled'))
    await expect(save()).resolves.toBe('cancelled')
    expect(fs.write).not.toHaveBeenCalled()
  })

  it('opens the share sheet on iOS', async () => {
    platform.OS = 'ios'
    await expect(save()).resolves.toBe('shared')
    expect(sharing.shareAsync).toHaveBeenCalledWith('file:///cache/a.pdf', {
      mimeType: 'application/pdf',
      dialogTitle: 'Lưu',
    })
  })

  it('describes each result in Vietnamese', () => {
    expect(describeSaveResult('saved', 'a.pdf')).toBe('Đã lưu a.pdf vào máy.')
    expect(describeSaveResult('shared', 'a.pdf')).toBe('Đã tải a.pdf.')
    expect(describeSaveResult('cancelled', 'a.pdf')).toContain('hủy')
  })
})
