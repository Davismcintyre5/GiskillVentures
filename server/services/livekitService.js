import { roomService, buildRoomName, createAccessToken } from '../config/livekit.js';
import logger from '../utils/logger.js';

export const ensureRoom = async (roomSuffix) => {
  const name = buildRoomName(roomSuffix);
  try {
    const rooms = await roomService.listRooms([name]);
    if (rooms.length === 0) {
      await roomService.createRoom({ name, emptyTimeout: 600, maxParticipants: 100 });
      logger.info({ room: name }, 'LiveKit room created');
    }
    return name;
  } catch (err) {
    logger.error({ err, room: name }, 'Failed to ensure room');
    throw err;
  }
};

export const issueToken = ({ identity, roomName, metadata = {} }) => {
  const at = createAccessToken(identity, roomName, metadata);
  return at.toJwt();
};

export const deleteRoom = async (roomSuffix) => {
  const name = buildRoomName(roomSuffix);
  try {
    await roomService.deleteRoom(name);
    logger.info({ room: name }, 'LiveKit room deleted');
  } catch (err) {
    logger.error({ err, room: name }, 'Failed to delete room');
  }
};

export const listParticipants = async (roomSuffix) => {
  const name = buildRoomName(roomSuffix);
  try {
    return await roomService.listParticipants(name);
  } catch (err) {
    logger.error({ err, room: name }, 'Failed to list participants');
    return [];
  }
};

export default { ensureRoom, issueToken, deleteRoom, listParticipants };