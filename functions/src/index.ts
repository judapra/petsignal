import * as functions from "firebase-functions/v1";
import {HttpsError} from "firebase-functions/v1/https";
import * as admin from "firebase-admin";

admin.initializeApp();
const db = admin.firestore();

// --- FUNÇÃO DE NOTIFICAÇÃO (NOVA) ---
export {sendReminders} from "./send-reminders";

// --- FUNÇÃO 1: CRIAR DOCUMENTO DO USUÁRIO (Sintaxe v1) ---
export const createUserDocument = functions.region("southamerica-east1")
  .auth.user().onCreate(async (user) => {
    functions.logger.log("Novo usuário criado:", user.uid, user.email);
    if (!user.email) {
      functions.logger.error("Usuário criado sem e-mail:", user.uid);
      return;
    }
    const newUserProfile = {
      uid: user.uid,
      email: user.email.toLowerCase(),
      displayName: user.displayName || "Usuário",
      photoURL: user.photoURL || null,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      fcmTokens: [], // Adiciona o campo de tokens
    };
    try {
      await db.collection("users").doc(user.uid).set(newUserProfile);
      functions.logger.log(
        "Documento do usuário criado com sucesso para:", user.uid
      );
    } catch (error) {
      functions.logger.error("Erro ao criar documento do usuário:", error);
    }
  });

// --- FUNÇÃO 2: COMPARTILHAR PERFIL DO PET (Sintaxe v1) ---
export const sharePetProfile = functions.region("southamerica-east1")
  .https.onCall(async (data, context) => {
    if (!context.auth) {
      throw new HttpsError("unauthenticated", "Você precisa estar logado.");
    }
    const {petId, targetUserEmail} = data;
    if (!petId || !targetUserEmail) {
      throw new HttpsError("invalid-argument", "Faltam parâmetros.");
    }
    try {
      const targetEmailClean = targetUserEmail.toLowerCase();
      const userQuery = await db.collection("users")
        .where("email", "==", targetEmailClean)
        .limit(1)
        .get();
      if (userQuery.empty) {
        throw new HttpsError("not-found", "Nenhum usuário com este e-mail.");
      }
      const targetUserId = userQuery.docs[0].id;
      if (targetUserId === context.auth.uid) {
        throw new HttpsError("invalid-argument",
          "Não pode compartilhar consigo mesmo.");
      }
      const petRef = db.collection("pets").doc(petId);
      await petRef.update({
        sharedWith: admin.firestore.FieldValue.arrayUnion(targetUserId),
      });
      return {success: true, message: "Perfil compartilhado com sucesso!"};
    } catch (error: unknown) {
      functions.logger.error("Erro ao compartilhar:", error);
      if (error instanceof HttpsError) throw error;
      throw new HttpsError("internal", "Erro inesperado.");
    }
  });

// --- FUNÇÃO 3: REMOVER COMPARTILHAMENTO (Sintaxe v1) ---
export const unsharePetProfile = functions.region("southamerica-east1")
  .https.onCall(async (data, context) => {
    if (!context.auth) {
      throw new HttpsError("unauthenticated", "Você precisa estar logado.");
    }
    const {petId, userIdToUnshare} = data;
    if (!petId || !userIdToUnshare) {
      throw new HttpsError("invalid-argument", "Faltam parâmetros.");
    }
    try {
      const petRef = db.collection("pets").doc(petId);
      const petDoc = await petRef.get();
      if (!petDoc.exists) {
        throw new HttpsError("not-found", "Pet não encontrado.");
      }
      if (petDoc.data()?.ownerId !== context.auth.uid) {
        throw new HttpsError("permission-denied", "Ação não permitida.");
      }
      await petRef.update({
        sharedWith: admin.firestore.FieldValue.arrayRemove(userIdToUnshare),
      });
      return {success: true, message: "Acesso removido com sucesso!"};
    } catch (error: unknown) {
      functions.logger.error("Erro ao remover compartilhamento:", error);
      if (error instanceof HttpsError) throw error;
      throw new HttpsError("internal", "Erro inesperado.");
    }
  });
