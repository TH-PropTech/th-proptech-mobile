import { describe, expect, it } from 'vitest'
import type { MobileContractView } from '../api/contracts-api'
import canonicalWorkspaceFixture from '../../../../../integration/fixtures/canonical-workspace.fixture.json'

describe('Mobile canonical workspace fixture', () => {
  it('preserves the server-owned artifact, amendment, and ledger states', () => {
    const shared = canonicalWorkspaceFixture as unknown as {
      document: MobileContractView['document']
      amendment: { status: string; governing: boolean }
      ledger: {
        fabric: MobileContractView['ledger']
        simulation: MobileContractView['ledger']
        unavailable: MobileContractView['ledger']
      }
    }

    expect(shared.document.mode).toBe('locked')
    expect(shared.document.canonicalArtifact?.templateVersion).toBe(3)
    expect(shared.document.canonicalArtifact?.canonicalContentHash).toBe(
      shared.document.lockedHash
    )
    expect(shared.amendment).toEqual(
      expect.objectContaining({ status: 'effective', governing: true })
    )
    expect(shared.ledger.fabric.status).toBe('confirmed-fabric')
    expect(shared.ledger.simulation.status).toBe('confirmed-simulation')
    expect(shared.ledger.unavailable.connectionState).toBe('unavailable')
  })
})
