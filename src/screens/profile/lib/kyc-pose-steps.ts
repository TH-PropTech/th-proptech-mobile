import type { KycPose } from '../api/kyc-api'

/** Face-direction challenge, in order. The first frame (looking straight) is the one matched against the ID. */
export const KYC_POSE_STEPS: readonly {
  pose: KycPose
  instruction: string
}[] = [
  { pose: 'center', instruction: 'Nhìn thẳng vào camera' },
  { pose: 'left', instruction: 'Quay mặt sang trái' },
  { pose: 'right', instruction: 'Quay mặt sang phải' },
  { pose: 'up', instruction: 'Nhìn thẳng và ngẩng nhẹ cằm' },
]
