/** Pairs two devices through the server, then opens a direct data channel between them. */
import type { Member, Signal } from "./protocol";
import { signaling, SignalError } from "./signaling";

/** Public address lookup, so that devices on different networks can find each other. */
const ICE_SERVERS: RTCIceServer[] = [{ urls: ["stun:stun.cloudflare.com:3478", "stun:stun.l.google.com:19302"] }];
const POLL_MS = 700;
const CONNECT_TIMEOUT_MS = 25_000;
const UNREACHABLE = "The devices couldn't reach each other directly. Put both on the same Wi-Fi and try again.";

export type ConnectionEvents = {
  /** This device now has a code to show (only when it isn't joining one). */
  onCode: (code: string) => void;
  onConnecting: () => void;
  onOpen: (channel: RTCDataChannel, maxMessageSize: number) => void;
  onMessage: (data: string | ArrayBuffer) => void;
  /** The end, for whatever reason. A message only when something went wrong. */
  onClose: (problem: string | null) => void;
};

/** Without `code`, waits for another device. With it, joins the device showing it. */
export function connect(code: string | null, events: ConnectionEvents) {
  const peer = new RTCPeerConnection({ iceServers: ICE_SERVERS });
  const isHost = code === null;
  let member: Member | null = null;
  let channel: RTCDataChannel | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let deadline: ReturnType<typeof setTimeout> | undefined;
  let done = false;
  let offered = false;
  let sending: Promise<unknown> = Promise.resolve();
  const early: RTCIceCandidateInit[] = [];

  const end = (problem: string | null) => {
    if (done) {
      return;
    }

    done = true;
    clearTimeout(timer);
    clearTimeout(deadline);
    channel?.close();
    peer.close();

    if (member) {
      void signaling.close(member);
    }

    events.onClose(problem);
  };

  const fail = (error: unknown) => end(error instanceof Error ? error.message : UNREACHABLE);

  // In order: an offer must arrive before the candidates that follow it.
  const send = (signal: Signal) => {
    sending = sending.then(() => (member && !done ? signaling.send(member, signal) : null)).catch(fail);
  };

  const attach = (next: RTCDataChannel) => {
    channel = next;
    next.binaryType = "arraybuffer";
    next.onmessage = (event) => events.onMessage(event.data);
    next.onclose = () => end(null);
    next.onopen = () => {
      clearTimeout(timer);
      clearTimeout(deadline);
      events.onOpen(next, peer.sctp?.maxMessageSize ?? 16_384);
    };
  };

  const startClock = () => {
    events.onConnecting();
    deadline ??= setTimeout(() => end(UNREACHABLE), CONNECT_TIMEOUT_MS);
  };

  peer.onicecandidate = (event) => {
    if (event.candidate) {
      send({ kind: "candidate", candidate: event.candidate.toJSON() });
    }
  };
  peer.onconnectionstatechange = () => {
    if (peer.connectionState === "failed") {
      end(channel?.readyState === "open" ? "The connection was lost." : UNREACHABLE);
    }
  };
  peer.ondatachannel = (event) => attach(event.channel);

  const addCandidate = (candidate: RTCIceCandidateInit) => peer.addIceCandidate(candidate).catch(() => {});

  const receive = async (signal: Signal) => {
    if (signal.kind === "candidate") {
      if (peer.remoteDescription) {
        await addCandidate(signal.candidate);
      } else {
        early.push(signal.candidate);
      }

      return;
    }

    await peer.setRemoteDescription({ type: signal.kind, sdp: signal.sdp });
    await Promise.all(early.splice(0).map(addCandidate));

    if (signal.kind === "offer") {
      await peer.setLocalDescription();
      send({ kind: "answer", sdp: peer.localDescription!.sdp });
    }
  };

  const poll = async () => {
    try {
      const reply = await signaling.poll(member!);

      if (done) {
        return;
      }

      if (isHost && reply.peer && !offered) {
        offered = true;
        startClock();
        attach(peer.createDataChannel("beam"));
        await peer.setLocalDescription();
        send({ kind: "offer", sdp: peer.localDescription!.sdp });
      }

      for (const signal of reply.signals) {
        await receive(signal);
      }
    } catch (error) {
      // A lost request is tried again; a room that is gone is not.
      if (!(error instanceof SignalError) || (error.status !== 0 && error.status < 500) || error.status === 503) {
        // Once the channel is open the server is no longer needed.
        if (channel?.readyState !== "open") {
          fail(error);
        }

        return;
      }
    }

    if (!done && channel?.readyState !== "open") {
      timer = setTimeout(poll, POLL_MS);
    }
  };

  void (async () => {
    try {
      member = isHost ? await signaling.open() : await signaling.join(code);

      if (done) {
        void signaling.close(member);
        return;
      }

      if (isHost) {
        events.onCode(member.code);
      } else {
        startClock();
      }

      await poll();
    } catch (error) {
      fail(error);
    }
  })();

  return { close: () => end(null) };
}
