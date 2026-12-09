import { WebhookReceiver } from 'livekit-server-sdk';
import env from '../../config/env.js';
import logger from '../../utils/logger.js';

const receiver = new WebhookReceiver(env.LIVEKIT_API_KEY, env.LIVEKIT_API_SECRET);

const livekitSignatureCheck = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization || req.get('Authorization');
    if (!authHeader) {
      return res.status(401).json({ success: false, message: 'Missing signature' });
    }

    const rawBody = req.rawBody || req.body;
    const bodyString =
      typeof rawBody === 'string' ? rawBody : JSON.stringify(rawBody);

    const event = await receiver.receive(bodyString, authHeader);
    req.livekitEvent = event;
    next();
  } catch (err) {
    logger.warn({ err }, 'LiveKit signature check failed');
    return res.status(401).json({ success: false, message: 'Invalid signature' });
  }
};

export default livekitSignatureCheck;