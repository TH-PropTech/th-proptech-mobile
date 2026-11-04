import { createElement } from 'react'
import { act, create } from 'react-test-renderer'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { Camera } from 'expo-camera'
import { Alert } from 'react-native'
import { checkKycPose, verifyKycFace } from './api/kyc-api'
import {
  describeFaceFailure,
  FACE_MISMATCH_MESSAGE,
  FACE_SPOOF_MESSAGE,
  useKycSelfie,
} from './use-kyc-selfie'

const mockEnv = vi.hoisted(() => ({ kycDemoMaintenanceMode: false }))

vi.mock('react-native', () => ({ Alert: { alert: vi.fn() } }))
vi.mock('expo-camera', () => ({
  Camera: { requestCameraPermissionsAsync: vi.fn() },
}))
vi.mock('@/shared/config/env', () => ({ env: mockEnv }))
vi.mock('./api/kyc-api', () => ({
  verifyKycFace: vi.fn(),
  checkKycPose: vi.fn(),
  imageUpload: (uri: string, name: string) => ({
    uri,
    name,
    type: 'image/jpeg',
  }),
}))
;(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true

const FACE_OK = {
  liveness: true,
  spoofScore: 0.1,
  match: true,
  distance: 0.4,
  threshold: 0.85,
}
const FRONT = 'file://front.jpg'

type Selfie = ReturnType<typeof useKycSelfie>

function mountHook(onVerified = vi.fn()): {
  current: () => Selfie
  onVerified: ReturnType<typeof vi.fn>
} {
  let latest: Selfie | undefined
  function Harness(): null {
    latest = useKycSelfie({ frontPreview: FRONT, onVerified })
    return null
  }
  act(() => {
    create(createElement(Harness))
  })
  return {
    current: () => {
      if (!latest) throw new Error('hook not mounted')
      return latest
    },
    onVerified,
  }
}

function attachCamera(
  hook: ReturnType<typeof mountHook>,
  takePictureAsync: ReturnType<typeof vi.fn>
): void {
  hook.current().cameraRef.current = { takePictureAsync } as never
}

async function mountWithSelfie(onVerified = vi.fn()) {
  vi.mocked(Camera.requestCameraPermissionsAsync).mockResolvedValue({
    granted: true,
  } as never)
  vi.mocked(checkKycPose).mockResolvedValue({
    faceFound: true,
    pose: 'center',
    matches: true,
  })
  const hook = mountHook(onVerified)
  await act(async () => hook.current().startCamera())
  attachCamera(hook, vi.fn().mockResolvedValue({ uri: 'file://selfie.jpg' }))
  for (let i = 0; i < 4; i++) {
    await act(async () => hook.current().capture())
  }
  return hook
}

describe('describeFaceFailure', () => {
  it('reports spoof before mismatch and null when both pass', () => {
    expect(
      describeFaceFailure({ ...FACE_OK, liveness: false, match: false })
    ).toBe(FACE_SPOOF_MESSAGE)
    expect(describeFaceFailure({ ...FACE_OK, match: false })).toBe(
      FACE_MISMATCH_MESSAGE
    )
    expect(describeFaceFailure(FACE_OK)).toBeNull()
  })
})

describe('useKycSelfie', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockEnv.kycDemoMaintenanceMode = false
  })

  it('advances only when liveness and match both pass', async () => {
    vi.mocked(verifyKycFace).mockResolvedValue(FACE_OK)
    const { current, onVerified } = await mountWithSelfie()

    await act(async () => current().verify())

    expect(onVerified).toHaveBeenCalledOnce()
    expect(current().isFaceVerified).toBe(true)
    expect(current().faceError).toBe('')
  })

  it('blocks a mismatch and allows a retake', async () => {
    vi.mocked(verifyKycFace).mockResolvedValue({ ...FACE_OK, match: false })
    const { current, onVerified } = await mountWithSelfie()

    await act(async () => current().verify())
    expect(onVerified).not.toHaveBeenCalled()
    expect(current().faceError).toBe(FACE_MISMATCH_MESSAGE)
    expect(current().isFaceVerified).toBe(false)

    act(() => current().retake())
    expect(current().selfiePreview).toBe('')
    expect(current().faceError).toBe('')
  })

  it('blocks a spoofed selfie', async () => {
    vi.mocked(verifyKycFace).mockResolvedValue({
      ...FACE_OK,
      liveness: false,
      match: false,
    })
    const { current, onVerified } = await mountWithSelfie()

    await act(async () => current().verify())

    expect(onVerified).not.toHaveBeenCalled()
    expect(current().faceError).toBe(FACE_SPOOF_MESSAGE)
  })

  it('shows the user-fixable message from a 422', async () => {
    vi.mocked(verifyKycFace).mockRejectedValue(
      new Error('Không tìm thấy khuôn mặt')
    )
    const { current, onVerified } = await mountWithSelfie()

    await act(async () => current().verify())

    expect(onVerified).not.toHaveBeenCalled()
    expect(current().faceError).toBe('Không tìm thấy khuôn mặt')
  })

  it('shows a generic message on a non-Error outage and never passes', async () => {
    vi.mocked(verifyKycFace).mockRejectedValue('boom')
    const { current, onVerified } = await mountWithSelfie()

    await act(async () => current().verify())

    expect(onVerified).not.toHaveBeenCalled()
    expect(current().faceError).toContain('Không thể xác thực khuôn mặt')
    expect(current().isFaceVerified).toBe(false)
  })

  it('reports a denied camera permission and never opens the camera', async () => {
    vi.mocked(Camera.requestCameraPermissionsAsync).mockResolvedValue({
      granted: false,
    } as never)
    const { current } = mountHook()

    await act(async () => current().startCamera())

    expect(Alert.alert).toHaveBeenCalledWith(
      'Vui lòng cấp quyền truy cập camera'
    )
    expect(current().isCameraActive).toBe(false)
    expect(current().selfiePreview).toBe('')
  })

  it('walks the four directions and keeps the straight frame as the selfie', async () => {
    vi.mocked(Camera.requestCameraPermissionsAsync).mockResolvedValue({
      granted: true,
    } as never)
    vi.mocked(checkKycPose).mockResolvedValue({
      faceFound: true,
      pose: 'center',
      matches: true,
    })
    const hook = mountHook()
    await act(async () => hook.current().startCamera())
    expect(hook.current().isCameraActive).toBe(true)
    const frames = ['straight', 'left', 'right', 'up']
    attachCamera(
      hook,
      vi.fn().mockImplementation(async () => ({
        uri: `file://${frames.shift()}.jpg`,
      }))
    )

    for (const pose of ['center', 'left', 'right', 'up']) {
      expect(vi.mocked(checkKycPose).mock.calls.length).toBeLessThan(4)
      await act(async () => hook.current().capture())
      expect(vi.mocked(checkKycPose).mock.lastCall?.[1]).toBe(pose)
    }

    expect(hook.current().selfiePreview).toBe('file://straight.jpg')
    expect(hook.current().isCameraActive).toBe(false)
  })

  it('stays on the same direction when the face is not turned the right way', async () => {
    vi.mocked(Camera.requestCameraPermissionsAsync).mockResolvedValue({
      granted: true,
    } as never)
    vi.mocked(checkKycPose).mockResolvedValue({
      faceFound: true,
      pose: 'center',
      matches: false,
    })
    const hook = mountHook()
    await act(async () => hook.current().startCamera())
    attachCamera(hook, vi.fn().mockResolvedValue({ uri: 'file://x.jpg' }))

    await act(async () => hook.current().capture())

    expect(hook.current().poseStep).toBe(0)
    expect(hook.current().faceError).toContain('Chưa đúng hướng')
    expect(hook.current().selfiePreview).toBe('')
  })

  it('ignores a capture that returns no photo', async () => {
    vi.mocked(Camera.requestCameraPermissionsAsync).mockResolvedValue({
      granted: true,
    } as never)
    const hook = mountHook()
    await act(async () => hook.current().startCamera())
    attachCamera(hook, vi.fn().mockResolvedValue(undefined))

    await act(async () => hook.current().capture())

    expect(checkKycPose).not.toHaveBeenCalled()
    expect(hook.current().selfiePreview).toBe('')
  })

  it('sends nothing in maintenance mode', async () => {
    const { current } = await mountWithSelfie()
    mockEnv.kycDemoMaintenanceMode = true

    await act(async () => current().verify())

    expect(verifyKycFace).not.toHaveBeenCalled()
    expect(Alert.alert).toHaveBeenCalled()
  })
})
