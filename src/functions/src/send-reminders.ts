import * as functions from "firebase-functions/v1";
import * as admin from "firebase-admin";
import {format, differenceInDays} from "date-fns";

const db = admin.firestore();

// Notifica sobre vacinas que vencem em 7 dias ou que venceram nos últimos 3 dias.
const REMINDER_WINDOW_DAYS = 7;
const PAST_DUE_WINDOW_DAYS = 3;


export const sendReminders = functions.region("southamerica-east1")
  .pubsub.schedule("every day 09:00")
  .timeZone("America/Sao_Paulo")
  .onRun(async () => {
    functions.logger.log("Iniciando verificação de lembretes de vacinas.");

    try {
      const today = new Date();
      const petsSnapshot = await db.collection("pets").get();

      if (petsSnapshot.empty) {
        functions.logger.log("Nenhum pet encontrado. Encerrando a função.");
        return null;
      }

      const userNotificationMap = new Map<string, {petName: string, vaccineName: string, dueDate: string}[]>();

      // 1. Agrupa os lembretes por usuário
      for (const petDoc of petsSnapshot.docs) {
        const pet = petDoc.data();
        const ownerId = pet.ownerId;
        const sharedWith = pet.sharedWith || [];
        const allUserIds = new Set([ownerId, ...sharedWith]);

        if (!pet.medicalHistory) continue;

        for (const record of pet.medicalHistory) {
          if (record.type === "Vaccination" && record.nextDueDate) {
            const nextDueDate = new Date(record.nextDueDate);
            const daysUntilDue = differenceInDays(nextDueDate, today);

            if (daysUntilDue <= REMINDER_WINDOW_DAYS && daysUntilDue >= -PAST_DUE_WINDOW_DAYS) {
              const reminder = {
                petName: pet.name,
                vaccineName: record.name,
                dueDate: format(nextDueDate, "dd/MM/yyyy"),
              };

              allUserIds.forEach((userId) => {
                if (!userNotificationMap.has(userId)) {
                  userNotificationMap.set(userId, []);
                }
                userNotificationMap.get(userId)?.push(reminder);
              });
            }
          }
        }
      }

      if (userNotificationMap.size === 0) {
        functions.logger.log("Nenhum lembrete de vacina para ser enviado hoje.");
        return null;
      }

      const allPromises = [];

      // 2. Envia as notificações agrupadas
      for (const [userId, reminders] of userNotificationMap.entries()) {
        const userDoc = await db.collection("users").doc(userId).get();
        if (!userDoc.exists) continue;

        const userData = userDoc.data();
        const tokens = userData?.fcmTokens;

        if (tokens && tokens.length > 0) {
          const firstReminder = reminders[0];
          const body = reminders.length === 1 ?
            `A vacina ${firstReminder.vaccineName} de ${firstReminder.petName} vence em ${firstReminder.dueDate}.` :
            `Você tem ${reminders.length} lembretes de vacinas, incluindo a ${firstReminder.vaccineName} de ${firstReminder.petName}.`;

          const message = {
            notification: {
              title: "🐾 Lembrete de Vacina do PetSignal!",
              body: body,
              icon: "https://petlife-njkd8.firebaseapp.com/icon-192x192.png",
              click_action: "https://petlife-njkd8.firebaseapp.com/",
            },
            tokens: tokens,
          };

          functions.logger.log(`Enviando ${reminders.length} lembrete(s) para o usuário ${userId}`);
          allPromises.push(admin.messaging().sendEachForMulticast(message).then((response) => {
            // Limpeza de tokens inválidos
            const tokensToRemove: Promise<any>[] = [];
            response.results.forEach((result, index) => {
              const error = result.error;
              if (error) {
                functions.logger.error(`Falha ao enviar para o token ${tokens[index]}`, error);
                if (error.code === "messaging/registration-token-not-registered") {
                  tokensToRemove.push(userDoc.ref.update({
                    fcmTokens: admin.firestore.FieldValue.arrayRemove(tokens[index]),
                  }));
                }
              }
            });
            return Promise.all(tokensToRemove);
          }));
        }
      }

      await Promise.all(allPromises);
      functions.logger.log("Notificações de lembretes enviadas com sucesso.");

    } catch (error) {
      functions.logger.error("Erro geral na função de lembretes:", error);
    }

    return null;
  });
