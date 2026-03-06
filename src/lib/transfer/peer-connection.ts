import type { RealtimeChannel } from '@supabase/supabase-js'

const log = (...args: unknown[]) => console.log('[PeerConnection]', ...args)

const ICE_SERVERS: RTCIceServer[] = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
]

interface SignalMessage {
  type: 'offer' | 'answer' | 'ice-candidate'
  data: unknown
}

/**
 * Wait for a specific broadcast event on a Supabase Realtime channel.
 * Returns a cleanup function.
 */
function onBroadcast(
  channel: RealtimeChannel,
  event: string,
  handler: (payload: unknown) => void,
): () => void {
  channel.on('broadcast', { event }, ({ payload }) => handler(payload))
  return () => {
    // Supabase doesn't expose removeListener for broadcast; channel cleanup handles it
  }
}

/** Create a peer connection as the sender (creates offer) */
export async function createSenderConnection(
  channel: RealtimeChannel,
): Promise<{ pc: RTCPeerConnection; dataChannel: RTCDataChannel }> {
  const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS })

  const dataChannel = pc.createDataChannel('book-transfer', {
    ordered: true,
  })
  dataChannel.binaryType = 'arraybuffer'

  // Exchange ICE candidates
  pc.onicecandidate = (event) => {
    if (event.candidate) {
      log('sending ICE candidate')
      channel.send({
        type: 'broadcast',
        event: 'signal',
        payload: {
          type: 'ice-candidate',
          data: event.candidate.toJSON(),
        } satisfies SignalMessage,
      })
    }
  }

  // Listen for remote ICE candidates
  onBroadcast(channel, 'signal', (payload) => {
    const msg = payload as SignalMessage
    if (msg.type === 'ice-candidate') {
      log('received remote ICE candidate')
      pc.addIceCandidate(new RTCIceCandidate(msg.data as RTCIceCandidateInit)).catch((e) =>
        console.error('[PeerConnection] Failed to add ICE candidate:', e),
      )
    } else if (msg.type === 'answer') {
      log('received answer')
      pc.setRemoteDescription(new RTCSessionDescription(msg.data as RTCSessionDescriptionInit)).catch((e) =>
        console.error('[PeerConnection] Failed to set remote description:', e),
      )
    }
  })

  // Create and send offer
  const offer = await pc.createOffer()
  await pc.setLocalDescription(offer)
  log('sending offer')
  channel.send({
    type: 'broadcast',
    event: 'signal',
    payload: {
      type: 'offer',
      data: offer,
    } satisfies SignalMessage,
  })

  // Wait for DataChannel to open
  await new Promise<void>((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error('DataChannel open timeout')), 30000)
    dataChannel.onopen = () => {
      clearTimeout(timeout)
      log('DataChannel opened (sender)')
      resolve()
    }
    dataChannel.onerror = (e) => {
      clearTimeout(timeout)
      reject(e)
    }
    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'failed') {
        clearTimeout(timeout)
        reject(new Error('Connection failed'))
      }
    }
  })

  return { pc, dataChannel }
}

/** Create a peer connection as the receiver (waits for offer, creates answer) */
export async function createReceiverConnection(
  channel: RealtimeChannel,
): Promise<{ pc: RTCPeerConnection; dataChannel: RTCDataChannel }> {
  const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS })

  // Exchange ICE candidates
  pc.onicecandidate = (event) => {
    if (event.candidate) {
      log('sending ICE candidate')
      channel.send({
        type: 'broadcast',
        event: 'signal',
        payload: {
          type: 'ice-candidate',
          data: event.candidate.toJSON(),
        } satisfies SignalMessage,
      })
    }
  }

  // Wait for DataChannel from sender
  const dataChannelPromise = new Promise<RTCDataChannel>((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error('DataChannel open timeout')), 30000)
    pc.ondatachannel = (event) => {
      const dc = event.channel
      dc.binaryType = 'arraybuffer'
      dc.onopen = () => {
        clearTimeout(timeout)
        log('DataChannel opened (receiver)')
        resolve(dc)
      }
      dc.onerror = (e) => {
        clearTimeout(timeout)
        reject(e)
      }
    }
    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'failed') {
        clearTimeout(timeout)
        reject(new Error('Connection failed'))
      }
    }
  })

  // Listen for signaling messages
  onBroadcast(channel, 'signal', async (payload) => {
    const msg = payload as SignalMessage
    if (msg.type === 'offer') {
      log('received offer')
      await pc.setRemoteDescription(new RTCSessionDescription(msg.data as RTCSessionDescriptionInit))
      const answer = await pc.createAnswer()
      await pc.setLocalDescription(answer)
      log('sending answer')
      channel.send({
        type: 'broadcast',
        event: 'signal',
        payload: {
          type: 'answer',
          data: answer,
        } satisfies SignalMessage,
      })
    } else if (msg.type === 'ice-candidate') {
      log('received remote ICE candidate')
      pc.addIceCandidate(new RTCIceCandidate(msg.data as RTCIceCandidateInit)).catch((e) =>
        console.error('[PeerConnection] Failed to add ICE candidate:', e),
      )
    }
  })

  const dataChannel = await dataChannelPromise
  return { pc, dataChannel }
}

/** Clean up a peer connection and data channel */
export function cleanupConnection(pc: RTCPeerConnection, dataChannel?: RTCDataChannel): void {
  try {
    dataChannel?.close()
  } catch { /* ignore */ }
  try {
    pc.close()
  } catch { /* ignore */ }
}
