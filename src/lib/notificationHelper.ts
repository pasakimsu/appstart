import { LocalNotifications } from '@capacitor/local-notifications';
import { Capacitor } from '@capacitor/core';

export async function requestNotificationPermission() {
  if (Capacitor.getPlatform() === 'web') {
    // Web Notification API
    if (!("Notification" in window)) {
      console.log("This browser does not support desktop notification");
      return false;
    }
    const permission = await Notification.requestPermission();
    return permission === "granted";
  } else {
    // Capacitor Native Notification API
    const status = await LocalNotifications.requestPermissions();
    return status.display === 'granted';
  }
}

export async function scheduleNotification(
  id: number,
  title: string,
  body: string,
  scheduleDate: Date
) {
  try {
    if (Capacitor.getPlatform() === 'web') {
      // Web logic: Since pure web doesn't support future scheduling without a server,
      // we just show an immediate notification for testing if the date is now,
      // or log it.
      console.log(`[Web Notification Scheduled] ${title} at ${scheduleDate.toLocaleString()}`);

      // If we want actual web alerts for testing:
      const timeout = scheduleDate.getTime() - Date.now();
      if (timeout > 0) {
        setTimeout(() => {
          new Notification(title, { body });
        }, timeout);
      }
    } else {
      // Native logic: Schedule actual system notification
      await LocalNotifications.schedule({
        notifications: [
          {
            title,
            body,
            id,
            schedule: { at: scheduleDate },
            sound: 'default',
            attachments: [],
            actionTypeId: '',
            extra: null
          }
        ]
      });
      console.log(`[Native Notification Scheduled] ID: ${id}`);
    }
  } catch (error) {
    console.error("Notification scheduling failed:", error);
  }
}

export async function cancelNotification(id: number) {
  if (Capacitor.getPlatform() !== 'web') {
    await LocalNotifications.cancel({
      notifications: [{ id }]
    });
  }
}
