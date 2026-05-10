// ─── Notifications Service (Expo Notifications) ─────────────────
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export async function requestNotificationPermissions() {
  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;
  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }
  return finalStatus === 'granted';
}

export async function scheduleCheckInNotification(minutes: number) {
  // Cancela notificaciones pendientes anteriores
  await Notifications.cancelAllScheduledNotificationsAsync();

  const triggerDate = new Date(Date.now() + minutes * 60 * 1000);

  const id = await Notifications.scheduleNotificationAsync({
    content: {
      title: '🌙 Moon Knight — Check-in',
      body: '¿Sigues bien? Confirma que estas OK',
      sound: 'default',
      data: { type: 'checkin' },
    },
    trigger: {
      date: triggerDate,
    } as any,
  });

  return id;
}

export async function sendMissedCheckInAlert(minutesLate: number) {
  await Notifications.scheduleNotificationAsync({
    content: {
      title: '⚠️ Check-in perdido',
      body: `No confirmaste en ${minutesLate} min. Tu tribu ha sido alertada.`,
      sound: 'default',
      data: { type: 'missed' },
    },
    trigger: null,
  });
}

export async function sendSOSAlert() {
  await Notifications.scheduleNotificationAsync({
    content: {
      title: '🚨 ALERTA DE EMERGENCIA',
      body: 'Has activado SOS. Tu ubicacion se comparte con tu tribu.',
      sound: 'default',
      data: { type: 'sos' },
    },
    trigger: null,
  });
}

export async function cancelAllNotifications() {
  await Notifications.cancelAllScheduledNotificationsAsync();
}

export function setupNotificationListeners(
  onCheckInResponse: (ok: boolean) => void
) {
  // Listener para cuando el usuario toca la notificación
  const subscription = Notifications.addNotificationResponseReceivedListener(
    (response) => {
      const data = response.notification.request.content.data;
      if (data?.type === 'checkin') {
        // Determinar acción según el botón presionado
        const actionId = response.actionIdentifier;
        if (actionId === 'ok') {
          onCheckInResponse(true);
        } else if (actionId === 'sos') {
          onCheckInResponse(false);
        }
      }
    }
  );

  return subscription;
}
