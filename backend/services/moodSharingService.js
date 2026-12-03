import AuditLog from "../models/AuditLog.js";
import Consent from "../models/Consent.js";
import { acceptConsent } from "./consentService.js";

const CONSENT_TYPE = "counselor_sharing";

export const resolveMoodSharingEnabled = (profile, consent) =>
  consent ? consent.isAccepted === true : profile?.shareMoodWithCounselor === true;

export const getMoodSharingConsent = async (userId) =>
  Consent.findOne({ userId, consentType: CONSENT_TYPE })
    .sort({ createdAt: -1 })
    .select("isAccepted");

export const isMoodSharingEnabled = async (userId, profile) => {
  const consent = await getMoodSharingConsent(userId);
  return resolveMoodSharingEnabled(profile, consent);
};

export const setMoodSharingEnabled = async (userId, enabled, metadata = {}) => {
  const latestConsent = await getMoodSharingConsent(userId);

  if (enabled) {
    if (latestConsent?.isAccepted) {
      return;
    }

    const consent = await acceptConsent(userId, CONSENT_TYPE, metadata);
    await AuditLog.create({
      userId,
      action: "CREATE",
      resourceType: "Consent",
      resourceId: consent._id,
      metadata: {
        consentType: CONSENT_TYPE,
        action: "enabled_from_profile",
      },
    });
    return;
  }

  const result = await Consent.updateMany(
    { userId, consentType: CONSENT_TYPE, isAccepted: true },
    { $set: { isAccepted: false, withdrawnAt: new Date() } }
  );
  if (result.modifiedCount > 0) {
    await AuditLog.create({
      userId,
      action: "UPDATE",
      resourceType: "Consent",
      metadata: {
        consentType: CONSENT_TYPE,
        action: "disabled_from_profile",
      },
    });
  }
};
