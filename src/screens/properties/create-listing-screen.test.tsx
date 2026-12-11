import { createElement, type ReactNode } from 'react'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { CreateListingScreen } from './create-listing-screen'

const mocks = vi.hoisted(() => ({
  back: vi.fn(),
  replace: vi.fn(),
  showToast: vi.fn(),
}))

vi.mock('expo-router', () => ({
  router: { back: mocks.back, replace: mocks.replace },
  useLocalSearchParams: () => ({}),
}))
vi.mock('@/hooks/use-app', () => ({
  useApp: () => ({ showToast: mocks.showToast }),
}))
vi.mock('@/hooks/use-image-picker', () => ({
  useImagePicker: () => ({
    images: [],
    pickImage: vi.fn(),
    takePhoto: vi.fn(),
    removeImage: vi.fn(),
  }),
}))
vi.mock('@/data/repository', () => ({
  mobileRepository: {
    createApartment: vi.fn(),
    resubmitApartment: vi.fn(),
  },
}))
vi.mock('@/features/apartment-posting/design-request-api', () => ({
  DESIGN_REQUEST_FAILED_MESSAGE: 'failed',
  sendDesignRequestAfterCreate: vi.fn(),
}))
vi.mock('@/shared/ui/screen', () => ({
  Screen: ({
    children,
    ...props
  }: {
    children: ReactNode
    scroll?: boolean
    padded?: boolean
  }) => createElement('Screen', props, children),
}))
vi.mock('@/shared/ui/keyboard-safe-view', () => ({
  KeyboardSafeView: ({ children }: { children: ReactNode }) =>
    createElement('KeyboardSafeView', null, children),
}))
vi.mock('@/shared/ui/app-header', () => ({ AppHeader: 'AppHeader' }))
vi.mock('@/features/apartment-posting/location-form', () => ({
  LocationForm: 'LocationForm',
}))
vi.mock('@/features/apartment-posting/details-form', () => ({
  DetailsForm: 'DetailsForm',
}))
vi.mock('@/features/apartment-posting/media-form', () => ({
  MediaForm: 'MediaForm',
}))
vi.mock('@/features/apartment-posting/review-form', () => ({
  ReviewForm: 'ReviewForm',
}))
vi.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons' }))
vi.mock('react-native', () => ({
  Text: 'Text',
  View: 'View',
}))
;(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true

describe('CreateListingScreen', () => {
  beforeEach(() => {
    mocks.back.mockReset()
    mocks.replace.mockReset()
    mocks.showToast.mockReset()
  })

  it('wraps AppHeader in px-5 with showBack and preserves step-aware onBack', () => {
    let renderer!: ReactTestRenderer
    act(() => {
      renderer = create(createElement(CreateListingScreen))
    })

    const screen = renderer.root.findByType('Screen' as never)
    expect(screen.props.scroll).toBe(false)
    expect(screen.props.padded).toBe(false)

    const headerWrapper = renderer.root
      .findAllByType('View' as never)
      .find(node => node.props.className?.includes('px-5'))
    expect(headerWrapper).toBeDefined()

    const header = headerWrapper!.findByType('AppHeader' as never)
    expect(header.props.title).toBe('Đăng tin cho thuê')
    expect(header.props.showBack).toBe(true)

    // At step 1, onBack exits the screen via router.back()
    act(() => {
      header.props.onBack()
    })
    expect(mocks.back).toHaveBeenCalledTimes(1)

    // Advance to step 2, then onBack returns to step 1 instead of router.back()
    const locationForm = renderer.root.findByType('LocationForm' as never)
    act(() => {
      locationForm.props.onNext()
    })
    expect(renderer.root.findAllByType('DetailsForm' as never)).toHaveLength(1)

    act(() => {
      renderer.root.findByType('AppHeader' as never).props.onBack()
    })
    expect(mocks.back).toHaveBeenCalledTimes(1)
    expect(renderer.root.findAllByType('LocationForm' as never)).toHaveLength(1)
  })
})
