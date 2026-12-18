import Attendance from '../../models/Attendance.js';
import LiveSession from '../../models/LiveSession.js';
import asyncHandler from '../../utils/asyncHandler.js';
import { success } from '../../utils/apiResponse.js';
import logger from '../../utils/logger.js';
import { LIVE_SESSION_STATUS } from '../../utils/constants.js';

export const handleLiveKitEvent = asyncHandler(async (req, res) => {
  const event = req.livekitEvent; 
  
  if (!event) return success(res, null, 'Ignored');

  if (event.event === 'participant_joined' || event.event === 'participant_left') {
    const roomName = event.room.name;
    const identity = event.participant.identity; 

    const session = await LiveSession.findOne({ roomName }).lean();
    if (!session) return success(res, null, 'Session not found');

    const isJoin = event.event === 'participant_joined';

    if (isJoin) {
      await LiveSession.updateOne(
        { _id: session._id, status: LIVE_SESSION_STATUS.SCHEDULED },
        { $set: { status: LIVE_SESSION_STATUS.LIVE, startedAt: new Date() } }
      );

      if (session.course) {
        await Attendance.findOneAndUpdate(
          { session: session._id, trainee: identity },
          { $set: { joinedAt: new Date() }, $setOnInsert: { course: session.course } },
          { upsert: true }
        );
      }
    } else {
      const attendance = session.course
        ? await Attendance.findOne({ session: session._id, trainee: identity })
        : null;
      if (attendance) {
        attendance.leftAt = new Date();
        if (attendance.joinedAt) {
          attendance.durationSeconds = Math.round((attendance.leftAt - attendance.joinedAt) / 1000);
        }
        await attendance.save();
      }
    }
  }

  return success(res, null, 'OK');
});

export default { handleLiveKitEvent };

