import { getSettingsConfig } from '../../config/adminConfig.js';
import { success } from '../../utils/apiResponse.js';
import asyncHandler from '../../utils/asyncHandler.js';

export const getMaintenanceState = asyncHandler(async (req, res) => {
  const settings = await getSettingsConfig();
  const m = settings.maintenance || {};

  return success(res, {
    web: m.web || 'off',
    staff: m.staff || 'off',
    trainee: m.trainee || 'off',
    allowOnlineAdmission: settings.allowOnlineAdmission !== false,
    message: m.message || '',
    updatedAt: m.updatedAt || new Date(),
  });
});

export default { getMaintenanceState };