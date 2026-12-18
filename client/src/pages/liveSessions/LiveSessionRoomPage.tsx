import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  Participant,
  Room,
  RoomEvent,
  Track,
  type TrackPublication,
} from 'livekit-client';
import {
  endLiveSession,
  getLiveSession,
  getLiveSessionToken,
  startLiveSession,
  type LiveSession,
} from '@/api/liveSessions';
import { Alert, Badge, Button, Card, Spinner } from '@/components/ui';
import Avatar from '@/components/ui/avatar';
import { useToast } from '@/hooks/useToast';
import { errorMessage } from '@/utils/errorMessage';
import { ROUTES } from '@/utils/constants';

type Props = { role: 'trainer' | 'trainee' | 'career' | 'customer' };
type ChatMessage = {
  id: string;
  type: 'chat' | 'reaction' | 'hand';
  identity: string;
  name: string;
  text?: string;
  raised?: boolean;
};
type ParticipantMetadata = { name?: string; role?: string; avatarUrl?: string };

const MIC_CONSTRAINTS: MediaTrackConstraints = {
  echoCancellation: true,
  noiseSuppression: true,
  autoGainControl: true,
};

const getMetadata = (participant: Participant): ParticipantMetadata => {
  if (!participant.metadata) return {};
  try {
    const metadata: unknown = JSON.parse(participant.metadata);
    if (!metadata || typeof metadata !== 'object') return {};
    return metadata as ParticipantMetadata;
  } catch {
    return {};
  }
};

const getPublication = (participant: Participant, source: Track.Source): TrackPublication | undefined =>
  participant.getTrackPublication(source);

const formatSessionDate = (date: string) =>
  new Intl.DateTimeFormat(undefined, { dateStyle: 'full', timeStyle: 'short' }).format(new Date(date));

const getElapsedSeconds = (
  startedAt: string | null,
  endedAt?: string | null,
  now = Date.now(),
) => {
  if (!startedAt) return null;
  const start = Date.parse(startedAt);
  const end = endedAt === undefined ? now : endedAt ? Date.parse(endedAt) : Number.NaN;
  if (!Number.isFinite(start) || !Number.isFinite(end) || end < start) return null;
  return Math.floor((end - start) / 1000);
};

const formatElapsedTime = (seconds: number) => {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainingSeconds = seconds % 60;
  return [hours, minutes, remainingSeconds]
    .map((part) => String(part).padStart(2, '0'))
    .join(':');
};

function MediaTile({
  participant,
  raised,
  isSpeaking = false,
  screen = false,
  className = '',
}: {
  participant: Participant;
  raised: boolean;
  isSpeaking?: boolean;
  screen?: boolean;
  className?: string;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const metadata = getMetadata(participant);
  const publication = getPublication(
    participant,
    screen ? Track.Source.ScreenShare : Track.Source.Camera,
  );
  const track = publication?.track;
  const cameraEnabled = participant.isCameraEnabled;
  const videoEnabled = screen ? Boolean(track) : Boolean(track && cameraEnabled);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !track) return;
    track.attach(video);
    return () => {
      track.detach(video);
    };
  }, [track]);

  return (
    <div className={`relative min-h-0 overflow-hidden rounded-xl bg-slate-950 ${screen ? 'h-full w-full' : 'min-h-0 sm:min-h-48'} ${isSpeaking ? 'speaker-card-active ring-2 ring-emerald-400' : ''} ${className}`}>
      {videoEnabled ? (
        <video ref={videoRef} autoPlay playsInline muted className={`h-full w-full ${screen ? 'object-contain' : 'object-cover'}`} />
      ) : screen ? (
        <div className="flex h-full items-center justify-center text-sm text-white/80">
          Reconnecting to screen share…
        </div>
      ) : (
        <div className="flex h-full min-h-0 items-center justify-center">
          <Avatar src={metadata.avatarUrl} name={metadata.name || participant.name || participant.identity} size="lg" className="h-20 w-20 text-xl" />
        </div>
      )}
      <div className="absolute inset-x-0 bottom-0 flex items-end justify-between bg-gradient-to-t from-black/75 to-transparent px-3 pb-3 pt-10 text-white">
        <div className="flex min-w-0 items-center gap-2">
          <span className="truncate text-sm font-medium">{metadata.name || participant.name || participant.identity}</span>
          {isSpeaking && (
            <span className="rounded-full bg-emerald-400 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-950">
              Speaking
            </span>
          )}
          {(metadata.role === 'trainer' || metadata.role === 'career') && (
            <span className="rounded-full bg-amber-400 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-950">
              {metadata.role === 'career' ? 'Host · Giskill Ventures' : 'Host · Trainer'}
            </span>
          )}
        </div>
        {raised && <span aria-label="Raised hand" title="Raised hand" className="text-xl">✋</span>}
      </div>
      {!screen && (metadata.role === 'trainer' || metadata.role === 'career') && (
        <span className="absolute right-3 top-3 rounded-full bg-amber-400 px-2 py-1 text-[10px] font-bold uppercase text-slate-950">Host</span>
      )}
    </div>
  );
}

function AudioTrackRenderer({ track }: { track: NonNullable<TrackPublication['track']> }) {
  const audioRef = useRef<HTMLAudioElement>(null);
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    track.attach(audio);
    return () => {
      track.detach(audio);
    };
  }, [track]);

  return <audio ref={audioRef} autoPlay />;
}

function ParticipantAudio({ participant }: { participant: Participant }) {
  const tracks = [...participant.audioTrackPublications.values()]
    .map((publication) => publication.track)
    .filter((track): track is NonNullable<TrackPublication['track']> => Boolean(track));
  return <>{tracks.map((track, index) => (
    <AudioTrackRenderer key={`${participant.identity}-${index}`} track={track} />
  ))}</>;
}

function MeetingRoom({
  room,
  role,
  session,
  onEnded,
}: {
  room: Room;
  role: Props['role'];
  session: LiveSession;
  onEnded: () => void;
}) {
  const stageRef = useRef<HTMLDivElement>(null);
  const soundContextRef = useRef<AudioContext | null>(null);
  const previousSpeakersRef = useRef<Set<string>>(new Set());
  const lastSpeakerSoundAtRef = useRef(0);
  const soundCuesEnabledRef = useRef(false);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [clockNow, setClockNow] = useState(Date.now);
  const [activeSpeakerIds, setActiveSpeakerIds] = useState<string[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [messageDraft, setMessageDraft] = useState('');
  const [raisedHands, setRaisedHands] = useState<string[]>([]);
  const [reactions, setReactions] = useState<ChatMessage[]>([]);
  const [micEnabled, setMicEnabled] = useState(true);
  const [cameraEnabled, setCameraEnabled] = useState(true);
  const [screenEnabled, setScreenEnabled] = useState(false);
  const [screenBusy, setScreenBusy] = useState(false);
  const [activePanel, setActivePanel] = useState<'participants' | 'chat' | null>(null);
  const [reactionPickerOpen, setReactionPickerOpen] = useState(false);
  const [controlsOpen, setControlsOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [soundCuesEnabled, setSoundCuesEnabled] = useState(false);
  const [mediaError, setMediaError] = useState('');
  const [endError, setEndError] = useState('');
  const [ending, setEnding] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const elapsedSeconds = session.status === 'live'
    ? getElapsedSeconds(session.startedAt, undefined, clockNow)
    : null;

  useEffect(() => {
    soundCuesEnabledRef.current = soundCuesEnabled;
  }, [soundCuesEnabled]);

  useEffect(() => {
    if (session.status !== 'live' || !session.startedAt) return undefined;
    const timer = window.setInterval(() => setClockNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [session.startedAt, session.status]);

  useEffect(() => {
    const updateParticipants = () => {
      const currentParticipants = [room.localParticipant, ...room.remoteParticipants.values()];
      const identities = new Set(currentParticipants.map((participant) => participant.identity));
      setParticipants(currentParticipants);
      setRaisedHands((current) => current.filter((identity) => identities.has(identity)));
      setScreenEnabled(room.localParticipant.isScreenShareEnabled);
    };
    const onTrackPublished = (publication: TrackPublication, participant: Participant) => {
      if (
        participant.identity !== room.localParticipant.identity &&
        publication.source === Track.Source.ScreenShare &&
        room.localParticipant.isScreenShareEnabled
      ) {
        void room.localParticipant.setScreenShareEnabled(false).catch(() => {});
        setMediaError('Screen sharing was stopped because another participant started sharing.');
      }
    };
    const onData = (payload: Uint8Array, participant?: Participant) => {
      try {
        const message: unknown = JSON.parse(new TextDecoder().decode(payload));
        if (!message || typeof message !== 'object') return;
        const incoming = message as ChatMessage;
        if (
          !['chat', 'reaction', 'hand'].includes(incoming.type) ||
          typeof incoming.id !== 'string' ||
          typeof incoming.identity !== 'string' ||
          (incoming.type === 'chat' && (typeof incoming.text !== 'string' || incoming.text.length > 1000)) ||
          (incoming.type === 'reaction' && (typeof incoming.text !== 'string' || incoming.text.length > 8)) ||
          (incoming.type === 'hand' && typeof incoming.raised !== 'boolean')
        ) return;
        const sender = participant ? getMetadata(participant) : {};
        const received = {
          ...incoming,
          name: participant
            ? sender.name || participant.identity
            : typeof incoming.name === 'string' ? incoming.name : 'Trainee',
        };
        if (incoming.type === 'hand') {
          setRaisedHands((current) => incoming.raised
            ? [...new Set([...current, incoming.identity])]
            : current.filter((identity) => identity !== incoming.identity));
        } else if (incoming.type === 'reaction') {
          setReactions((current) => [...current.slice(-7), received]);
          window.setTimeout(
            () => setReactions((current) => current.filter((reaction) => reaction.id !== incoming.id)),
            3000,
          );
        } else {
          setMessages((current) => current.some((item) => item.id === incoming.id)
            ? current
            : [...current.slice(-49), received]);
        }
      } catch {
        toast({ title: 'Unable to read a meeting message', variant: 'danger' });
      }
    };

    updateParticipants();
    room
      .on(RoomEvent.ParticipantConnected, updateParticipants)
      .on(RoomEvent.ParticipantDisconnected, updateParticipants)
      .on(RoomEvent.TrackSubscribed, updateParticipants)
      .on(RoomEvent.TrackUnsubscribed, updateParticipants)
      .on(RoomEvent.TrackPublished, updateParticipants)
      .on(RoomEvent.TrackPublished, onTrackPublished)
      .on(RoomEvent.TrackUnpublished, updateParticipants)
      .on(RoomEvent.LocalTrackPublished, updateParticipants)
      .on(RoomEvent.LocalTrackUnpublished, updateParticipants)
      .on(RoomEvent.TrackMuted, updateParticipants)
      .on(RoomEvent.TrackUnmuted, updateParticipants)
      .on(RoomEvent.DataReceived, onData);
    return () => {
      room
        .off(RoomEvent.ParticipantConnected, updateParticipants)
        .off(RoomEvent.ParticipantDisconnected, updateParticipants)
        .off(RoomEvent.TrackSubscribed, updateParticipants)
        .off(RoomEvent.TrackUnsubscribed, updateParticipants)
        .off(RoomEvent.TrackPublished, updateParticipants)
        .off(RoomEvent.TrackPublished, onTrackPublished)
        .off(RoomEvent.TrackUnpublished, updateParticipants)
        .off(RoomEvent.LocalTrackPublished, updateParticipants)
        .off(RoomEvent.LocalTrackUnpublished, updateParticipants)
        .off(RoomEvent.TrackMuted, updateParticipants)
        .off(RoomEvent.TrackUnmuted, updateParticipants)
        .off(RoomEvent.DataReceived, onData);
    };
  }, [room, toast]);

  useEffect(() => {
    const updateFullscreen = () => {
      setIsFullscreen(document.fullscreenElement === stageRef.current);
    };
    document.addEventListener('fullscreenchange', updateFullscreen);
    return () => document.removeEventListener('fullscreenchange', updateFullscreen);
  }, []);

  useEffect(() => {
    const playSoundCue = () => {
      if (!soundCuesEnabledRef.current) return;
      const AudioContextConstructor = window.AudioContext;
      if (!AudioContextConstructor) {
        setMediaError('Speaking sound cues are not supported by this browser.');
        return;
      }

      try {
        const context = soundContextRef.current || new AudioContextConstructor();
        soundContextRef.current = context;
        const playTone = () => {
          const oscillator = context.createOscillator();
          const gain = context.createGain();
          const startAt = context.currentTime;
          oscillator.type = 'sine';
          oscillator.frequency.setValueAtTime(740, startAt);
          gain.gain.setValueAtTime(0.0001, startAt);
          gain.gain.exponentialRampToValueAtTime(0.02, startAt + 0.015);
          gain.gain.exponentialRampToValueAtTime(0.0001, startAt + 0.12);
          oscillator.connect(gain);
          gain.connect(context.destination);
          oscillator.start(startAt);
          oscillator.stop(startAt + 0.13);
        };

        if (context.state === 'suspended') {
          void context.resume().then(playTone).catch(() => {
            setMediaError('Allow sound in your browser to hear speaking cues.');
          });
        } else {
          playTone();
        }
      } catch {
        setMediaError('Could not play the speaking sound cue.');
      }
    };

    const onActiveSpeakersChanged = (speakers: Participant[]) => {
      const nextIds = speakers.map((speaker) => speaker.identity);
      setActiveSpeakerIds(nextIds);

      const previousIds = previousSpeakersRef.current;
      const newSpeakerStarted = nextIds.some((identity) => !previousIds.has(identity));
      previousSpeakersRef.current = new Set(nextIds);
      if (!newSpeakerStarted) return;

      const now = Date.now();
      if (now - lastSpeakerSoundAtRef.current < 900) return;
      lastSpeakerSoundAtRef.current = now;
      playSoundCue();
    };
    const onParticipantDisconnected = () => {
      const connectedIds = new Set([
        room.localParticipant.identity,
        ...room.remoteParticipants.keys(),
      ]);
      setActiveSpeakerIds((current) => current.filter((identity) => connectedIds.has(identity)));
    };

    room
      .on(RoomEvent.ActiveSpeakersChanged, onActiveSpeakersChanged)
      .on(RoomEvent.ParticipantDisconnected, onParticipantDisconnected);
    onActiveSpeakersChanged(room.activeSpeakers);

    return () => {
      room.off(RoomEvent.ActiveSpeakersChanged, onActiveSpeakersChanged);
      room.off(RoomEvent.ParticipantDisconnected, onParticipantDisconnected);
      if (soundContextRef.current && soundContextRef.current.state !== 'closed') {
        void soundContextRef.current.close();
        soundContextRef.current = null;
      }
    };
  }, [room]);

  const publish = async (message: Omit<ChatMessage, 'identity' | 'name'>) => {
    const metadata = getMetadata(room.localParticipant);
    const outgoing: ChatMessage = {
      ...message,
      identity: room.localParticipant.identity,
      name: metadata.name || room.localParticipant.name || 'Trainee',
    };
    await room.localParticipant.publishData(
      new TextEncoder().encode(JSON.stringify(outgoing)),
      { reliable: true },
    );
    if (outgoing.type === 'chat') {
      setMessages((current) => current.some((item) => item.id === outgoing.id)
        ? current
        : [...current.slice(-49), outgoing]);
    } else if (outgoing.type === 'hand') {
      setRaisedHands((current) => outgoing.raised
        ? [...new Set([...current, outgoing.identity])]
        : current.filter((identity) => identity !== outgoing.identity));
    } else {
      setReactions((current) => [...current.slice(-7), outgoing]);
      window.setTimeout(
        () => setReactions((current) => current.filter((reaction) => reaction.id !== outgoing.id)),
        3000,
      );
    }
  };

  const sendMessage = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const text = messageDraft.trim();
    if (!text) return;
    try {
      await publish({ id: crypto.randomUUID(), type: 'chat', text });
      setMessageDraft('');
    } catch (error) {
      setMediaError(`Chat message could not be sent: ${errorMessage(error)}`);
    }
  };

  const toggleMicrophone = async () => {
    try {
      await room.localParticipant.setMicrophoneEnabled(!micEnabled, MIC_CONSTRAINTS);
      setMicEnabled((enabled) => !enabled);
      setMediaError('');
    } catch (error) {
      setMediaError(`Microphone could not be changed: ${errorMessage(error)}`);
    }
  };

  const toggleCamera = async () => {
    try {
      await room.localParticipant.setCameraEnabled(!cameraEnabled);
      setCameraEnabled((enabled) => !enabled);
      setMediaError('');
    } catch (error) {
      setMediaError(`Camera could not be changed: ${errorMessage(error)}`);
    }
  };

  const toggleScreen = async () => {
    if (screenBusy) return;
    setScreenBusy(true);
    try {
      if (!room.localParticipant.isScreenShareEnabled) {
        const otherPresenter = participants.find(
          (participant) =>
            participant.identity !== room.localParticipant.identity &&
            participant.isScreenShareEnabled,
        );
        if (otherPresenter) {
          setMediaError(`${getMetadata(otherPresenter).name || otherPresenter.name || 'Another participant'} is already sharing their screen.`);
          return;
        }
      }
      await room.localParticipant.setScreenShareEnabled(
        !room.localParticipant.isScreenShareEnabled,
        { audio: false, selfBrowserSurface: 'exclude', surfaceSwitching: 'include' },
      );
      setScreenEnabled(room.localParticipant.isScreenShareEnabled);
      setMediaError('');
    } catch (error) {
      setMediaError(`Screen sharing could not be changed: ${errorMessage(error)}`);
    } finally {
      setScreenBusy(false);
    }
  };

  const screenParticipants = participants.filter((participant) => participant.isScreenShareEnabled);
  const remoteScreenParticipant = screenParticipants.find(
    (participant) => participant.identity !== room.localParticipant.identity,
  ) || null;
  const screenParticipant = remoteScreenParticipant || screenParticipants[0] || null;
  const handRaised = raisedHands.includes(room.localParticipant.identity);
  const toggleFullscreen = async () => {
    try {
      if (document.fullscreenElement === stageRef.current) {
        await document.exitFullscreen();
      } else {
        await stageRef.current?.requestFullscreen();
      }
    } catch (error) {
      setMediaError(`Fullscreen could not be changed: ${errorMessage(error)}`);
    }
  };
  const endMeeting = async () => {
    setEnding(true);
    setEndError('');
    try {
      await endLiveSession(session._id, role === 'career' ? 'career' : 'trainer');
      await room.disconnect();
      await queryClient.invalidateQueries({ queryKey: ['live-sessions', role] });
      onEnded();
    } catch (error) {
      setEndError(errorMessage(error));
      setEnding(false);
    }
  };

  return (
    <div className="space-y-2 sm:space-y-3">
      {mediaError && <Alert variant="warning" title="Device or chat issue">{mediaError}</Alert>}
      {endError && <Alert variant="danger" title="Could not end session">{endError}</Alert>}
      <div
        ref={stageRef}
        className={`relative flex h-[calc(100dvh-13rem)] min-h-[280px] flex-col overflow-hidden rounded-xl bg-slate-950 p-2 text-white sm:h-[calc(100vh-11rem)] sm:min-h-[480px] sm:p-5 ${isFullscreen ? 'h-[100dvh] min-h-0 rounded-none sm:h-screen' : ''}`}
      >
        <div className="flex min-h-0 flex-1 items-stretch justify-center">
          {screenParticipant ? (
            <MediaTile
              participant={screenParticipant}
              screen
              raised={raisedHands.includes(screenParticipant.identity)}
              isSpeaking={activeSpeakerIds.includes(screenParticipant.identity)}
              className="flex-1"
            />
          ) : participants.length ? (
            <div
              className={`meeting-participant-gallery w-full min-h-0 gap-2 sm:gap-3 ${participants.length <= 2 ? 'meeting-participant-gallery--few' : ''}`}
              role="region"
              aria-label="Participant gallery. Scroll or swipe to see more participants."
              tabIndex={0}
            >
              {participants.map((participant) => (
                <MediaTile
                  key={participant.identity}
                  participant={participant}
                  raised={raisedHands.includes(participant.identity)}
                  isSpeaking={activeSpeakerIds.includes(participant.identity)}
                />
              ))}
            </div>
          ) : (
            <div className="flex flex-1 items-center justify-center text-sm text-white/80">
              Waiting for participants…
            </div>
          )}
        </div>

        {screenParticipant && (
          <div className="absolute left-5 top-5 rounded-full bg-black/60 px-3 py-1 text-xs text-white">
            {getMetadata(screenParticipant).name || screenParticipant.name || 'Participant'} is sharing
          </div>
        )}
        {elapsedSeconds !== null && (
          <div className="absolute right-3 top-3 rounded-full bg-black/60 px-3 py-1 text-xs font-medium tabular-nums text-white">
            Elapsed {formatElapsedTime(elapsedSeconds)}
          </div>
        )}

        <div className="pointer-events-none absolute inset-x-0 top-5 flex justify-center gap-2">
          {reactions.map((reaction) => (
            <span key={reaction.id} className="animate-bounce rounded-full bg-white/95 px-4 py-2 text-3xl shadow-lg" title={reaction.name}>
              {reaction.text}
            </span>
          ))}
        </div>

        <div className={`absolute inset-x-2 bottom-2 z-20 sm:static sm:mt-3 sm:flex sm:shrink-0 sm:flex-wrap sm:items-center sm:justify-center sm:gap-2 sm:border-t sm:border-white/15 sm:pt-3 ${controlsOpen ? 'rounded-xl border border-white/20 bg-slate-900/95 p-2 shadow-2xl backdrop-blur sm:border-0 sm:bg-transparent sm:p-0 sm:shadow-none sm:backdrop-blur-none' : ''}`}>
          <div className="flex justify-center sm:hidden">
            <Button
              variant="secondary"
              aria-expanded={controlsOpen}
              onClick={() => setControlsOpen((open) => !open)}
            >
              {controlsOpen ? 'Hide controls' : 'Meeting controls'}
            </Button>
          </div>
          <div className={`${controlsOpen ? 'mt-2 grid' : 'hidden'} max-h-[42dvh] grid-cols-2 gap-2 overflow-y-auto sm:mt-0 sm:flex sm:max-h-none sm:flex-wrap sm:items-center sm:justify-center sm:gap-2 sm:overflow-visible`}>
          <Button
            variant={micEnabled ? 'secondary' : 'danger'}
            aria-pressed={micEnabled}
            onClick={() => void toggleMicrophone()}
          >
            {micEnabled ? 'Turn mic off' : 'Turn mic on'}
          </Button>
          <Button
            variant={cameraEnabled ? 'secondary' : 'danger'}
            aria-pressed={cameraEnabled}
            onClick={() => void toggleCamera()}
          >
            {cameraEnabled ? 'Turn video off' : 'Turn video on'}
          </Button>
          <Button
            variant={screenEnabled ? 'accent' : 'secondary'}
            loading={screenBusy}
            disabled={Boolean(remoteScreenParticipant) && !screenEnabled}
            onClick={() => void toggleScreen()}
          >
            {screenEnabled ? 'Stop my screen share' : remoteScreenParticipant ? 'Screen in use' : 'Share screen'}
          </Button>
          <Button
            variant={handRaised ? 'accent' : 'secondary'}
            onClick={() => void publish({
              id: crypto.randomUUID(),
              type: 'hand',
              raised: !handRaised,
            }).catch((error: unknown) => setMediaError(errorMessage(error)))}
          >
            {handRaised ? 'Lower hand' : 'Raise hand'}
          </Button>
          <div className="relative">
            <Button
              variant={reactionPickerOpen ? 'accent' : 'secondary'}
              aria-expanded={reactionPickerOpen}
              onClick={() => setReactionPickerOpen((open) => !open)}
            >
              React
            </Button>
            {reactionPickerOpen && (
              <div className="absolute bottom-full left-1/2 z-20 mb-2 flex -translate-x-1/2 gap-1 rounded-xl border border-border bg-surface p-2 shadow-xl">
                {['👍', '👏', '❤️', '🎉'].map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    aria-label={`React ${emoji}`}
                    className="rounded-lg p-2 text-2xl hover:bg-surface-muted"
                    onClick={() => {
                      setReactionPickerOpen(false);
                      void publish({ id: crypto.randomUUID(), type: 'reaction', text: emoji })
                        .catch((error: unknown) => setMediaError(errorMessage(error)));
                    }}
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            )}
          </div>
          <Button
            variant={activePanel === 'participants' ? 'accent' : 'secondary'}
            onClick={() => setActivePanel((panel) => panel === 'participants' ? null : 'participants')}
          >
            Participants · {participants.length}
          </Button>
          <Button
            variant={activePanel === 'chat' ? 'accent' : 'secondary'}
            onClick={() => setActivePanel((panel) => panel === 'chat' ? null : 'chat')}
          >
            Chat
          </Button>
          <Button variant="secondary" onClick={() => void toggleFullscreen()}>
            {isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
          </Button>
          <Button
            variant={soundCuesEnabled ? 'accent' : 'secondary'}
            aria-pressed={soundCuesEnabled}
            onClick={() => setSoundCuesEnabled((enabled) => !enabled)}
          >
            Sound cues {soundCuesEnabled ? 'on' : 'off'}
          </Button>
          {role === 'trainer' || role === 'career' ? (
            <Button variant="danger" loading={ending} onClick={() => void endMeeting()}>
              End meeting for everyone
            </Button>
          ) : (
            <Button variant="outline" onClick={onEnded}>Leave meeting</Button>
          )}
          </div>
        </div>

        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            width: 1,
            height: 1,
            overflow: 'hidden',
            opacity: 0,
            pointerEvents: 'none',
          }}
        >
          {participants
            .filter((participant) => participant !== room.localParticipant)
            .map((participant) => (
              <ParticipantAudio key={participant.identity} participant={participant} />
            ))}
        </div>

        {activePanel && (
        <aside className="absolute inset-y-3 left-3 right-3 z-30 flex w-auto flex-col rounded-xl border border-border bg-surface p-4 text-text shadow-2xl sm:left-auto sm:w-96">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <h2 className="font-semibold">
              {activePanel === 'participants' ? `Participants (${participants.length})` : 'Live chat'}
            </h2>
            <button
              type="button"
              onClick={() => setActivePanel(null)}
              aria-label="Close panel"
              className="rounded px-2 py-1 text-text-muted hover:bg-surface-muted hover:text-text"
            >
              Close
            </button>
          </div>
          {activePanel === 'participants' ? (
            <div className="mt-3 space-y-3 overflow-y-auto">
              {participants.map((participant) => {
                const metadata = getMetadata(participant);
                return (
                  <div key={participant.identity} className="flex items-center gap-3 rounded-lg bg-surface-muted p-3">
                    <Avatar src={metadata.avatarUrl} name={metadata.name || participant.name || participant.identity} size="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-text">{metadata.name || participant.name || participant.identity}</p>
                      <p className="text-xs text-text-muted">
                        {metadata.role === 'trainer'
                          ? 'Host · Trainer'
                          : metadata.role === 'career'
                            ? 'Host · Giskill Ventures'
                            : metadata.role === 'customer'
                              ? 'Customer'
                              : 'Trainee'}
                      </p>
                    </div>
                    {raisedHands.includes(participant.identity) && <span title="Raised hand">✋</span>}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="mt-3 flex min-h-0 flex-1 flex-col">
              <div className="flex-1 space-y-3 overflow-y-auto">
                {messages.length === 0 ? (
                  <p className="py-8 text-center text-sm text-text-muted">Say hello to your class.</p>
                ) : messages.map((message) => (
                  <div key={message.id} className="rounded-lg bg-surface-muted p-3">
                    <p className="text-xs font-semibold text-text">{message.name}</p>
                    <p className="mt-1 break-words text-sm text-text">{message.text}</p>
                  </div>
                ))}
              </div>
              <form onSubmit={(event) => void sendMessage(event)} className="mt-3 flex gap-2">
                <input
                  value={messageDraft}
                  onChange={(event) => setMessageDraft(event.target.value)}
                  maxLength={1000}
                  aria-label="Write a chat message"
                  placeholder="Write a message…"
                  className="h-10 min-w-0 flex-1 rounded border border-border bg-surface px-3 text-sm text-text"
                />
                <Button type="submit" disabled={!messageDraft.trim()}>Send</Button>
              </form>
            </div>
          )}
        </aside>
        )}
      </div>
    </div>
  );
}

export default function LiveSessionRoomPage({ role }: Props) {
  const { sessionId = '' } = useParams<{ sessionId: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [room, setRoom] = useState<Room | null>(null);
  const [joinError, setJoinError] = useState('');
  const [deviceNotice, setDeviceNotice] = useState('');
  const [starting, setStarting] = useState(false);
  const customerCredentials = role === 'customer'
    ? {
      reference: searchParams.get('reference') || '',
      email: searchParams.get('email') || '',
    }
    : undefined;

  const sessionQuery = useQuery({
    queryKey: ['live-session', role, sessionId],
    queryFn: () => getLiveSession(role, sessionId, customerCredentials),
    enabled: Boolean(sessionId),
  });
  const session = sessionQuery.data;
  const sessionStatus = session?.status || 'scheduled';

  const connectMutation = useMutation({
    mutationFn: async () => {
      const credentials = await getLiveSessionToken(role, sessionId, customerCredentials);
      const liveRoom = new Room({
        adaptiveStream: true,
        dynacast: true,
        audioCaptureDefaults: MIC_CONSTRAINTS,
      });
      try {
        await liveRoom.connect(credentials.url, credentials.token);
        const deviceErrors: string[] = [];
        try {
          await liveRoom.localParticipant.setMicrophoneEnabled(true, MIC_CONSTRAINTS);
        } catch {
          deviceErrors.push('Your microphone could not be enabled.');
        }
        try {
          await liveRoom.localParticipant.setCameraEnabled(true);
        } catch {
          deviceErrors.push('Your camera could not be enabled.');
        }
        return { room: liveRoom, deviceNotice: deviceErrors.join(' ') };
      } catch (error) {
        await liveRoom.disconnect();
        throw error;
      }
    },
    onSuccess: ({ room: liveRoom, deviceNotice: notice }) => {
      setJoinError('');
      setDeviceNotice(notice);
      setRoom(liveRoom);
    },
    onError: (error) => setJoinError(errorMessage(error)),
  });

  const startAndJoin = async () => {
    if (!session) return;
    setJoinError('');
    setStarting(true);
    try {
      if ((role === 'trainer' || role === 'career') && sessionStatus === 'scheduled') {
        const started = await startLiveSession(session._id, role);
        queryClient.setQueryData(['live-session', role, sessionId], started);
        await queryClient.invalidateQueries({ queryKey: ['live-sessions', role] });
      }
      await connectMutation.mutateAsync();
    } catch (error) {
      setJoinError(errorMessage(error));
    } finally {
      setStarting(false);
    }
  };

  useEffect(() => () => {
    if (room) void room.disconnect();
  }, [room]);

  useEffect(() => {
    if (!room) return;
    const onDisconnected = () => {
      setRoom(null);
      setJoinError('The meeting connection ended. You can try joining again.');
    };
    room.on(RoomEvent.Disconnected, onDisconnected);
    return () => {
      room.off(RoomEvent.Disconnected, onDisconnected);
    };
  }, [room]);

  const leaveMeeting = () => {
    if (room) void room.disconnect();
    setRoom(null);
    void queryClient.invalidateQueries({ queryKey: ['live-session', role, sessionId] });
    navigate(
      role === 'trainer'
        ? ROUTES.TEACHER_LIVE_SESSIONS
        : role === 'career'
          ? ROUTES.CAREER_BIDS
          : role === 'customer'
            ? `${ROUTES.SERVICE_REQUEST_TRACK}?reference=${encodeURIComponent(customerCredentials?.reference || '')}`
            : ROUTES.TRAINEE_LIVE_SESSIONS,
    );
  };

  if (sessionQuery.isLoading) return <div className="flex justify-center py-16"><Spinner size="lg" /></div>;
  if (sessionQuery.isError || !session) {
    return <Card className="p-6"><Alert variant="danger" title="Unable to load session">{errorMessage(sessionQuery.error)}</Alert></Card>;
  }

  const courseTitle = session.serviceName
    || (typeof session.course === 'string' ? 'Course' : session.course?.title || 'Service');
  const trainer = typeof session.trainer === 'string'
    ? { name: 'Host', photoUrl: '' }
    : session.trainer || { name: 'Giskill Ventures', photoUrl: '' };
  const canJoin = sessionStatus === 'live'
    || ((role === 'trainer' || role === 'career') && sessionStatus === 'scheduled');
  const backPath = role === 'trainer'
    ? ROUTES.TEACHER_LIVE_SESSIONS
    : role === 'career'
      ? ROUTES.CAREER_BIDS
      : role === 'customer'
        ? `${ROUTES.SERVICE_REQUEST_TRACK}?reference=${encodeURIComponent(customerCredentials?.reference || '')}`
        : ROUTES.TRAINEE_LIVE_SESSIONS;
  const actualDurationSeconds = sessionStatus === 'ended'
    ? getElapsedSeconds(session.startedAt, session.endedAt)
    : null;

  return (
    <div className="space-y-5">
      <Link to={backPath} className="inline-flex text-sm font-medium text-text-muted hover:text-text">← All live sessions</Link>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-sm font-medium text-text-muted">{courseTitle}</p>
          <h1 className="mt-1 text-2xl font-bold text-text">{session.title}</h1>
        </div>
        <Badge variant={sessionStatus === 'live' ? 'danger' : sessionStatus === 'scheduled' ? 'info' : 'default'}>
          {sessionStatus === 'live' ? 'Live now' : sessionStatus}
        </Badge>
      </div>

      {room ? (
        <MeetingRoom
          room={room}
          role={role}
          session={session}
          onEnded={leaveMeeting}
        />
      ) : (
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
          <Card className="space-y-5 p-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-text-muted">Date and time</p>
                <p className="mt-1 font-medium text-text">{formatSessionDate(session.scheduledAt)}</p>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-text-muted">Scheduled duration</p>
                <p className="mt-1 font-medium text-text">{session.durationMinutes} minutes</p>
              </div>
              {sessionStatus === 'ended' && (
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-text-muted">Meeting lasted</p>
                  <p className="mt-1 font-medium text-text">
                    {actualDurationSeconds === null
                      ? 'Not recorded'
                      : formatElapsedTime(actualDurationSeconds)}
                  </p>
                </div>
              )}
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-text-muted">Expected participants</p>
                <p className="mt-1 font-medium text-text">{session.expectedParticipants ?? 1}</p>
                <p className="mt-1 text-xs text-text-muted">Trainer and active course trainees</p>
              </div>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-text-muted">Meeting details</p>
              <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-text">
                {session.description || 'No extra details were added for this meeting.'}
              </p>
            </div>
            {role === 'trainee' && (
              <div className="flex items-center gap-3 border-t border-border pt-4">
                <Avatar src={trainer.photoUrl} name={trainer.name} size="md" />
                <div>
                  <p className="text-xs text-text-muted">Host · Trainer</p>
                  <p className="font-medium text-text">{trainer.name}</p>
                </div>
              </div>
            )}
            {joinError && <Alert variant="danger" title="Could not join meeting">{joinError}</Alert>}
            {deviceNotice && <Alert variant="warning" title="Camera or microphone unavailable">{deviceNotice}</Alert>}
            <div className="flex flex-wrap gap-3 border-t border-border pt-4">
              {canJoin && (
                <Button
                  loading={starting || connectMutation.isPending}
                  onClick={() => void startAndJoin()}
                >
                  {sessionStatus === 'scheduled'
                    ? role === 'career'
                      ? 'Start meeting & notify customer'
                      : 'Start meeting & notify trainees'
                    : 'Join live meeting'}
                </Button>
              )}
              {sessionStatus === 'scheduled' && (role === 'trainee' || role === 'customer') && (
                <p className="self-center text-sm text-text-muted">You can join once your trainer starts the meeting.</p>
              )}
              {sessionStatus === 'ended' && <p className="self-center text-sm text-text-muted">This meeting has ended.</p>}
              {sessionStatus === 'cancelled' && <p className="self-center text-sm text-text-muted">This meeting was cancelled.</p>}
            </div>
          </Card>
          <Card className="p-5">
            <h2 className="font-semibold text-text">Meeting features</h2>
            <ul className="mt-3 space-y-2 text-sm text-text-muted">
              <li>• Camera and microphone controls</li>
              <li>• Live screen sharing</li>
              <li>• Participant list with host badge</li>
              <li>• In-meeting chat, reactions, and raised hands</li>
            </ul>
            {(role === 'trainer' || role === 'career') && sessionStatus === 'scheduled' && (
              <p className="mt-4 rounded-lg bg-surface-muted p-3 text-xs leading-5 text-text-muted">
                Starting opens the meeting room for the scheduled participants.
              </p>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}