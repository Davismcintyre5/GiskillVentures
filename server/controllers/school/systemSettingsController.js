import SystemSettings from '../../models/SystemSettings.js';
import asyncHandler from '../../utils/asyncHandler.js';
import { success } from '../../utils/apiResponse.js';
import { refreshAdminConfig } from '../../config/adminConfig.js';
import { getIO } from '../../config/socket.js';
import { SOCKET_EVENTS } from '../../utils/constants.js';
import { dispatch } from '../../utils/dispatcher.js';
import emailService from '../../services/emailService.js';
import { getBrand } from '../../config/brand.js';

export const getSettings = asyncHandler(async (req, res) => {
  const settings = await SystemSettings.findOne().lean();
  return success(res, settings);
});

export const updateSettings = asyncHandler(async (req, res) => {
  const allowed = [
    'emailEnabled', 'smsEnabled', 'certificateAutoIssue', 'notificationEmailEnabled',
    'maintenanceAlertThresholdHours', 'allowOnlineAdmission', 'backupEnabled', 'backupFrequency',
    'backupEmailOnComplete', 'backupEmailRecipients', 'backupRetentionDays'
  ];

  const updates = {};
  for (const key of allowed) {
    if (req.body[key] !== undefined) updates[key] = req.body[key];
  }

  const settings = await SystemSettings.findOneAndUpdate({}, { $set: updates }, { new: true, runValidators: true });
  await refreshAdminConfig();
  return success(res, settings, 'Settings updated');
});

export const updateMaintenance = asyncHandler(async (req, res) => {
  const { web, staff, trainee, message } = req.body;
  
  const settings = await SystemSettings.findOne();
  settings.maintenance = {
    web: web || settings.maintenance.web,
    staff: staff || settings.maintenance.staff,
    trainee: trainee || settings.maintenance.trainee,
    message: message !== undefined ? message : settings.maintenance.message,
    updatedAt: new Date(),
    updatedBy: req.user.id,
  };
  
  await settings.save();
  await refreshAdminConfig();

  try {
    getIO().emit(SOCKET_EVENTS.MAINTENANCE_UPDATED, settings.maintenance);
  } catch (err) {
    
  }

  return success(res, settings.maintenance, 'Maintenance updated');
});

export default { getSettings, updateSettings, updateMaintenance };

