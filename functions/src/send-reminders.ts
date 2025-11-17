
import * as functions from "firebase-functions/v1";
import * as admin from "firebase-admin";

const db = admin.firestore();
const messaging = admin.messaging();

export const sendReminders = functions
  .region("southamerica-east1")
  .pubsub.schedule("every 1 minutes") // Placeholder: runs every minute for testing. Will change to daily.
  .onRun(async () => {
    functions.logger.log("Iniciando verificação de lembretes.");

    // Busca todos os usuários que têm tokens de notificação
    const usersSnapshot = await db.collection("users")
      .where("fcmTokens", "!=", [])
      .get();

    if (usersSnapshot.empty) {
      functions.logger.log("Nenhum usuário com token de notificação foi encontrado.");
      return null;
    }

    const allPromises: Promise<admin.messaging.BatchResponse>[] = [];

    // Lógica de teste: envia uma notificação "Olá" para cada usuário com token
    usersSnapshot.forEach((userDoc) => {
      const userData = userDoc.data();
      const tokens = userData.fcmTokens;

      if (tokens && tokens.length > 0) {
        const message = {
          notification: {
            title: "Teste de Notificação PetSignal!",
            body: `Olá ${userData.displayName || "Tutor"}! Suas notificações estão funcionando.`,
            icon: "https://petlife-njkd8.firebaseapp.com/icon-192x192.png",
          },
          tokens: tokens,
        };
        functions.logger.log(`Enviando notificação de teste para ${userDoc.id}`);
        allPromises.push(messaging.sendEachForMulticast(message));
      }
    });

    try {
      await Promise.all(allPromises);
      functions.logger.log("Notificações de teste enviadas com sucesso.");
    } catch (error) {
      functions.logger.error("Erro ao enviar notificações de teste:", error);
    }

    return null;
  });
