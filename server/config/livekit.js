import { RoomServiceClient, AccessToken } from 'livekit-server-sdk';
import env from './env.js';

export const roomService = new RoomServiceClient(
  env.LIVEKIT_URL,
  env.LIVEKIT_API_KEY,
  env.LIVEKIT_API_SECRET,
);

export const buildRoomName = (suffix) =>
  `${env.LIVEKIT_ROOM_PREFIX}-${suffix}`;

export const createAccessToken = (identity, roomName, metadata = {}, ttl = '2h') => {
  const at = new AccessToken(env.LIVEKIT_API_KEY, env.LIVEKIT_API_SECRET, {
    identity,
    ttl,
    metadata: JSON.stringify(metadata),
  });
  at.addGrant({
    roomJoin: true,
    room: roomName,
    canPublish: true,
    canSubscribe: true,
  });
  return at;
};

export const getLiveKitConfig = () => ({
  url: env.LIVEKIT_URL,
  apiKey: env.LIVEKIT_API_KEY,
});