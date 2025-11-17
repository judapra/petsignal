
"use client";

import {
  collection,
  query,
  where,
  getDocs,
  doc,
  getDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  arrayUnion,
  arrayRemove,
  writeBatch,
  setDoc,
  WriteBatch,
} from "firebase/firestore";
import { getDownloadURL, ref, uploadBytesResumable } from "firebase/storage";
import type { Expense, MedicalRecord, Pet, Examination, WeightLog, CareLocation, UserProfile, AuditInfo } from "./types";
import { db, storage, getFirebaseAuth } from "./firebase";
import { User } from "firebase/auth";


// Helper function to get current user info for audit
const getAuditInfo = (user: User, isNew: boolean): AuditInfo => {
  const isoDate = new Date().toISOString();
  if (isNew) {
    return {
      createdAt: isoDate,
      createdBy: user.uid,
      createdByName: user.displayName || user.email || "Usuário Anônimo",
    };
  }
  return {
    updatedAt: isoDate,
    updatedBy: user.uid,
    updatedByName: user.displayName || user.email || "Usuário Anônimo",
  };
};

export async function uploadPetPhoto(photoFile: File, userId: string): Promise<string> {
  if (!userId) {
    throw new Error("Usuário não autenticado para fazer upload de fotos.");
  }
  const filePath = `pet-photos/${userId}/${Date.now()}-${photoFile.name}`;
  const storageRef = ref(storage, filePath);

  return new Promise((resolve, reject) => {
    const uploadTask = uploadBytesResumable(storageRef, photoFile);

    uploadTask.on("state_changed",
      null,
      (error) => {
        // Lida com erros de upload
        console.error("Erro no upload da foto:", error);
        reject(new Error("Falha ao fazer upload da foto do pet. Código: " + error.code));
      },
      () => {
        // Upload concluído com sucesso, agora pega a URL de download
        getDownloadURL(uploadTask.snapshot.ref).then((downloadURL) => {
          resolve(downloadURL);
        }).catch(reject);
      }
    );
  });
}

export async function uploadProfilePhoto(photoFile: File, userId: string): Promise<string> {
  if (!userId) {
    throw new Error("Usuário não autenticado para fazer upload de fotos.");
  }
  const filePath = `profile-photos/${userId}/${Date.now()}-${photoFile.name}`;
  const storageRef = ref(storage, filePath);

  return new Promise((resolve, reject) => {
    const uploadTask = uploadBytesResumable(storageRef, photoFile);
    uploadTask.on("state_changed",
      () => {},
      (error) => {
        console.error("Erro no upload da foto de perfil:", error);
        reject(new Error("Falha ao fazer upload da foto."));
      },
      () => {
        getDownloadURL(uploadTask.snapshot.ref).then((downloadURL) => {
          resolve(downloadURL);
        }).catch(reject);
      }
    );
  });
}

export async function uploadVaccinationProof(proofFile: File, userId: string, petId: string): Promise<string> {
  if (!userId) {
    throw new Error("Usuário não autenticado para fazer upload de arquivos.");
  }
  const filePath = `vaccination-proofs/${userId}/${petId}/${Date.now()}-${proofFile.name}`;
  const storageRef = ref(storage, filePath);

  return new Promise((resolve, reject) => {
    const uploadTask = uploadBytesResumable(storageRef, proofFile);
    uploadTask.on(
      "state_changed",
      null,
      (error) => {
        console.error("Erro no upload do comprovante de vacina:", error);
        reject(new Error("Falha ao fazer upload do comprovante."));
      },
      () => {
        getDownloadURL(uploadTask.snapshot.ref).then((downloadURL) => {
          resolve(downloadURL);
        }).catch(reject);
      }
    );
  });
}

export async function uploadExamFile(examFile: File | null, userId: string, petId: string): Promise<string | null> {
  if (!examFile) return null;
  if (!userId) {
    throw new Error("Usuário não autenticado para fazer upload de arquivos.");
  }
  const filePath = `exam-files/${userId}/${petId}/${Date.now()}-${examFile.name}`;
  const storageRef = ref(storage, filePath);

  return new Promise((resolve, reject) => {
    const uploadTask = uploadBytesResumable(storageRef, examFile);
    uploadTask.on(
      "state_changed",
      null,
      (error) => {
        console.error("Erro no upload do exame:", error);
        reject(new Error("Falha ao fazer upload do arquivo de exame."));
      },
      () => {
        getDownloadURL(uploadTask.snapshot.ref).then((downloadURL) => {
          resolve(downloadURL);
        }).catch(reject);
      }
    );
  });
}

export async function uploadConsultationAttachment(attachmentFile: File, userId: string, petId: string): Promise<string> {
  if (!userId) {
    throw new Error("Usuário não autenticado para fazer upload de arquivos.");
  }
  const filePath = `consultation-attachments/${userId}/${petId}/${Date.now()}-${attachmentFile.name}`;
  const storageRef = ref(storage, filePath);

  return new Promise((resolve, reject) => {
    const uploadTask = uploadBytesResumable(storageRef, attachmentFile);
    uploadTask.on(
      "state_changed",
      null,
      (error) => {
        console.error("Erro no upload do anexo:", error);
        reject(new Error("Falha ao fazer upload do anexo da consulta."));
      },
      () => {
        getDownloadURL(uploadTask.snapshot.ref).then((downloadURL) => {
          resolve(downloadURL);
        }).catch(reject);
      }
    );
  });
}

// Busca pets dos quais o usuário é dono OU com quem o pet foi compartilhado.
export async function getPetsForUser(userId: string | undefined): Promise<Pet[]> {
  if (!userId) return [];

  const petsRef = collection(db, "pets");

  // Consulta 1: Pets onde o usuário é o dono
  const ownerQuery = query(petsRef, where("ownerId", "==", userId));

  // Consulta 2: Pets compartilhados com o usuário
  const sharedQuery = query(petsRef, where("sharedWith", "array-contains", userId));

  try {
    const [ownerSnapshot, sharedSnapshot] = await Promise.all([
      getDocs(ownerQuery),
      getDocs(sharedQuery),
    ]);

    const petsMap = new Map<string, Pet>();

    ownerSnapshot.forEach((doc) => {
      petsMap.set(doc.id, {id: doc.id, ...doc.data()} as Pet);
    });

    sharedSnapshot.forEach((doc) => {
      if (!petsMap.has(doc.id)) {
        petsMap.set(doc.id, {id: doc.id, ...doc.data()} as Pet);
      }
    });

    return Array.from(petsMap.values());
  } catch (error) {
    console.error("Erro ao buscar pets do Firestore:", error);
    return [];
  }
}

// Adiciona um novo pet ao Firestore.
export async function addPet(
  petData: Omit<Pet, "id" | "ownerId">,
  userId: string
): Promise<void> {
  const auth = getFirebaseAuth();
  const currentUser = auth.currentUser;
  if (!userId || !currentUser) {
    throw new Error("O usuário deve estar logado para adicionar um pet.");
  }

  try {
    const petsRef = collection(db, "pets");
    const auditInfo = getAuditInfo(currentUser, true);
    await addDoc(petsRef, {
      ...petData,
      ownerId: userId,
      ...auditInfo,
      // createdAt and createdBy are now in auditInfo
    });

    // Ensure user document exists
    const userRef = doc(db, "users", currentUser.uid);
    await setDoc(userRef, {
      uid: currentUser.uid,
      email: currentUser.email?.toLowerCase(),
      displayName: currentUser.displayName,
      photoURL: currentUser.photoURL,
    }, {merge: true});
  } catch (error) {
    console.error("Erro ao adicionar pet ao Firestore:", error);
    throw new Error("Falha ao adicionar pet.");
  }
}


// Atualiza um pet existente no Firestore.
export async function updatePet(
  petId: string,
  petData: Partial<Pet>
): Promise<void> {
  const auth = getFirebaseAuth();
  const currentUser = auth.currentUser;
  if (!currentUser) throw new Error("Usuário não autenticado.");

  try {
    const petRef = doc(db, "pets", petId);
    // Cria uma cópia do objeto para não modificar o original
    const dataToUpdate = {...petData};

    // Remove campos que não devem ser atualizados ou que são imutáveis
    delete (dataToUpdate as Partial<Pet>).id;
    delete (dataToUpdate as Partial<Pet>).ownerId;

    const auditInfo = getAuditInfo(currentUser, false);

    await updateDoc(petRef, {
      ...dataToUpdate,
      ...auditInfo,
    });
  } catch (error) {
    console.error("Erro ao atualizar pet no Firestore:", error);
    throw new Error("Falha ao atualizar pet.");
  }
}

// Exclui um pet do Firestore.
export async function deletePet(petId: string): Promise<void> {
  try {
    const petRef = doc(db, "pets", petId);
    await deleteDoc(petRef);
  } catch (error) {
    console.error("Erro ao excluir pet no Firestore:", error);
    throw new Error("Falha ao excluir pet.");
  }
}


// Adiciona um novo registro médico a um pet específico no Firestore.
export async function addMedicalRecord(
  petId: string,
  recordData: Omit<MedicalRecord, "id">
): Promise<string> {
  const auth = getFirebaseAuth();
  const currentUser = auth.currentUser;
  if (!currentUser) throw new Error("Usuário não autenticado.");

  try {
    const petRef = doc(db, "pets", petId);
    const batch = writeBatch(db);

    const newRecordId = `${Date.now()}`;
    const auditInfo = getAuditInfo(currentUser, true);
    const newRecord = {
      id: newRecordId,
      ...recordData,
      ...auditInfo,
    };

    // For Bath&Grooming, set initial status
    if (newRecord.type === "BathAndGrooming") {
      newRecord.status = "scheduled";
    }

    batch.update(petRef, {
      medicalHistory: arrayUnion(newRecord),
    });

    // For types other than Bath&Grooming, add expense immediately if cost is present
    if (newRecord.type !== "BathAndGrooming" && newRecord.cost && newRecord.cost > 0) {
      const categoryMap = {
        "Vaccination": "Veterinário",
        "Consultation": "Veterinário",
        "Medication": "Medicamentos",
      } as const;
      await addExpense(petId, {
        item: newRecord.name,
        cost: newRecord.cost,
        date: newRecord.date,
        category: categoryMap[newRecord.type] || "Outros",
        originatingRecordId: newRecordId,
        isRecurring: false,
      }, currentUser, batch); // Pass batch to addExpense
    }

    await batch.commit();
    return newRecordId;
  } catch (error) {
    console.error("Erro ao adicionar registro médico:", error);
    throw new Error("Falha ao adicionar registro médico.");
  }
}

export async function updateMedicalRecord(
  petId: string,
  recordId: string,
  recordData: Partial<Omit<MedicalRecord, "id">>,
  newCost?: number
): Promise<void> {
  const auth = getFirebaseAuth();
  const currentUser = auth.currentUser;
  if (!currentUser) throw new Error("Usuário não autenticado.");

  const batch = writeBatch(db);
  const petRef = doc(db, "pets", petId);

  try {
    const petSnap = await getDoc(petRef);
    if (!petSnap.exists()) throw new Error("Pet não encontrado.");

    const petData = petSnap.data() as Pet;
    const medicalHistory = [...petData.medicalHistory];
    const expenses = [...petData.expenses];

    const recordIndex = medicalHistory.findIndex((r) => r.id === recordId);
    if (recordIndex === -1) throw new Error("Registro médico não encontrado.");

    const auditInfo = getAuditInfo(currentUser, false);

    // Update the medical record
    medicalHistory[recordIndex] = {...medicalHistory[recordIndex], ...recordData, ...auditInfo};

    // If cost is explicitly passed (from the form), update it on the record
    if (newCost !== undefined) {
      medicalHistory[recordIndex].cost = newCost;
    }
    const finalCost = medicalHistory[recordIndex].cost;


    // Handle associated expense, but only if the record is NOT a scheduled Bath&Grooming
    const isCompletedService = medicalHistory[recordIndex].type !== "BathAndGrooming" ||
      medicalHistory[recordIndex].status === "completed";
    const expenseIndex = expenses.findIndex((e) => e.originatingRecordId === recordId);

    if (isCompletedService && finalCost !== undefined) {
      if (expenseIndex !== -1) { // Expense exists
        if (finalCost > 0) {
          // Update existing expense
          expenses[expenseIndex].cost = finalCost;
          expenses[expenseIndex].date = recordData.date || expenses[expenseIndex].date;
          expenses[expenseIndex].item = recordData.name || expenses[expenseIndex].item;
          expenses[expenseIndex] = {...expenses[expenseIndex], ...auditInfo};
        } else {
          // Remove expense if cost is 0 or less
          expenses.splice(expenseIndex, 1);
        }
      } else if (finalCost > 0) { // No expense exists, but new cost is positive
        // Create a new expense
        const categoryMap = {
          "Vaccination": "Veterinário",
          "Consultation": "Veterinário",
          "Medication": "Medicamentos",
          "BathAndGrooming": "Banho e Tosa",
        };
        const category = categoryMap[medicalHistory[recordIndex].type] || "Outros";

        expenses.push({
          id: `${Date.now()}_exp`,
          item: recordData.name || medicalHistory[recordIndex].name,
          cost: finalCost,
          date: recordData.date || medicalHistory[recordIndex].date,
          category: category as Expense["category"],
          originatingRecordId: recordId,
          isRecurring: false,
          ...getAuditInfo(currentUser, true)
        });
      }
    }

    batch.update(petRef, {medicalHistory, expenses});

    await batch.commit();
  } catch (error) {
    console.error("Erro ao atualizar registro médico e/ou despesa:", error);
    throw new Error("Falha ao atualizar registro médico.");
  }
}

export async function completeBathAndGrooming(petId: string, recordId: string): Promise<void> {
  const auth = getFirebaseAuth();
  const currentUser = auth.currentUser;
  if (!currentUser) throw new Error("Usuário não autenticado.");

  const petRef = doc(db, "pets", petId);
  const batch = writeBatch(db);
  try {
    const petSnap = await getDoc(petRef);
    if (!petSnap.exists()) throw new Error("Pet não encontrado.");

    const petData = petSnap.data() as Pet;
    const medicalHistory = [...petData.medicalHistory];
    const recordIndex = medicalHistory.findIndex((r) => r.id === recordId);
    if (recordIndex === -1) throw new Error("Registro de Banho e Tosa não encontrado.");

    const record = medicalHistory[recordIndex];
    if (record.type !== "BathAndGrooming") throw new Error("Registro não é um Banho e Tosa.");

    // Mark as completed
    record.status = "completed";
    record.updatedAt = new Date().toISOString();
    record.updatedBy = currentUser.uid;
    record.updatedByName = currentUser.displayName || currentUser.email || undefined;

    batch.update(petRef, {medicalHistory: medicalHistory});

    // Add expense if cost exists
    if (record.cost && record.cost > 0) {
      const expenseExists = petData.expenses.some((e) => e.originatingRecordId === recordId);
      if (!expenseExists) {
        const newExpense: Omit<Expense, "id"> = {
          item: record.name,
          cost: record.cost,
          date: record.date,
          category: "Banho e Tosa",
          originatingRecordId: record.id,
          isRecurring: false,
          ...getAuditInfo(currentUser, true)
        };
        // Can't use our `addExpense` helper directly with a batch, so we replicate the logic
        batch.update(petRef, {
          expenses: arrayUnion({id: `${Date.now()}_exp`, ...newExpense}),
        });
      }
    }
    await batch.commit();
  } catch (error) {
    console.error("Erro ao concluir Banho e Tosa:", error);
    throw new Error("Falha ao concluir o serviço.");
  }
}

export async function deleteMedicalRecord(petId: string, recordId: string): Promise<void> {
  const batch = writeBatch(db);
  const petRef = doc(db, "pets", petId);

  try {
    const petSnap = await getDoc(petRef);
    if (!petSnap.exists()) throw new Error("Pet não encontrado.");

    const petData = petSnap.data() as Pet;
    const recordToDelete = petData.medicalHistory.find((r) => r.id === recordId);

    if (!recordToDelete) throw new Error("Registro médico não encontrado.");

    // Remove the medical record itself
    batch.update(petRef, {
      medicalHistory: arrayRemove(recordToDelete),
    });

    // Find and remove the associated expense, if it exists (new logic)
    let expenseToDelete = petData.expenses.find((e) => e.originatingRecordId === recordId);

    // Fallback for old data: try to find a matching expense if no originatingRecordId is present
    if (!expenseToDelete) {
      expenseToDelete = petData.expenses.find((e) =>
        !e.originatingRecordId &&
                e.item === recordToDelete.name &&
                new Date(e.date).toDateString() === new Date(recordToDelete.date).toDateString()
      );
    }

    if (expenseToDelete) {
      batch.update(petRef, {
        expenses: arrayRemove(expenseToDelete),
      });
    }

    await batch.commit();
  } catch (error) {
    console.error("Erro ao excluir registro médico e/ou despesa associada:", error);
    throw new Error("Falha ao excluir registro médico.");
  }
}


// Adiciona uma nova despesa a um pet específico no Firestore.
export async function addExpense(
  petId: string,
  expenseData: Omit<Expense, "id">,
  user: User, // Pass the user object
  batch?: WriteBatch, // Optional Firestore batch
): Promise<void> {

  try {
    const petRef = doc(db, "pets", petId);
    const auditInfo = getAuditInfo(user, true);
    const newExpense = {
      id: `${Date.now()}`, // ID simples baseado no timestamp
      ...expenseData,
      ...auditInfo
    };

    if (batch) {
      batch.update(petRef, {expenses: arrayUnion(newExpense)});
    } else {
      await updateDoc(petRef, {
        expenses: arrayUnion(newExpense),
      });
    }
  } catch (error) {
    console.error("Erro ao adicionar despesa:", error);
    throw new Error("Falha ao adicionar despesa.");
  }
}

export async function updateExpense(
  petId: string,
  expenseId: string,
  expenseData: Partial<Omit<Expense, "id" | "originatingRecordId">>
): Promise<void> {
  const auth = getFirebaseAuth();
  const currentUser = auth.currentUser;
  if (!currentUser) throw new Error("Usuário não autenticado.");

  const petRef = doc(db, "pets", petId);
  try {
    const petSnap = await getDoc(petRef);
    if (!petSnap.exists()) throw new Error("Pet não encontrado.");

    const petData = petSnap.data() as Pet;
    const expenses = petData.expenses || [];

    const expenseIndex = expenses.findIndex((e) => e.id === expenseId);
    if (expenseIndex === -1) throw new Error("Despesa não encontrada.");

    const auditInfo = getAuditInfo(currentUser, false);

    // Atualiza a despesa no array
    expenses[expenseIndex] = {...expenses[expenseIndex], ...expenseData, ...auditInfo};

    await updateDoc(petRef, {expenses: expenses});
  } catch (error) {
    console.error("Erro ao atualizar despesa:", error);
    throw new Error("Falha ao atualizar despesa.");
  }
}


export async function deleteExpense(petId: string, expenseId: string): Promise<void> {
  try {
    const petRef = doc(db, "pets", petId);
    const petSnap = await getDoc(petRef);
    if (!petSnap.exists()) throw new Error("Pet não encontrado.");

    const petData = petSnap.data() as Pet;
    const expenseToDelete = petData.expenses.find((e) => e.id === expenseId);

    if (!expenseToDelete) throw new Error("Despesa não encontrada.");

    // Only allow deletion if it wasn't created by a medical record
    if (expenseToDelete.originatingRecordId) {
      throw new Error("Esta despesa foi gerada por um registro médico e não pode ser excluída separadamente.");
    }

    await updateDoc(petRef, {
      expenses: arrayRemove(expenseToDelete),
    });
  } catch (error) {
    console.error("Erro ao excluir despesa:", error);
    throw error; // Re-throw the original error to be caught by the UI
  }
}


export async function addExamination(petId: string, examData: Omit<Examination, "id">): Promise<string> {
    const auth = getFirebaseAuth();
    const currentUser = auth.currentUser;
    if (!currentUser) throw new Error("Usuário não autenticado.");

  try {
    const petRef = doc(db, "pets", petId);
    const newExamId = `${Date.now()}`;
    const auditInfo = getAuditInfo(currentUser, true);
    const newExam = {
      id: newExamId,
      ...examData,
      ...auditInfo,
      originatingRecordId: newExamId, // Self-reference for expense tracking
    };

    const batch = writeBatch(db);

    batch.update(petRef, {
      examinations: arrayUnion(newExam),
    });

    // If cost is provided, add an expense
    if (examData.cost && examData.cost > 0) {
      const newExpense = {
        id: `${Date.now()}_exp`,
        item: examData.name,
        cost: examData.cost,
        date: examData.date,
        category: "Veterinário" as const,
        originatingRecordId: newExamId,
        isRecurring: false,
        ...auditInfo
      };
      batch.update(petRef, {
        expenses: arrayUnion(newExpense),
      });
    }

    await batch.commit();
    return newExamId;
  } catch (error) {
    console.error("Erro ao adicionar exame:", error);
    throw new Error("Falha ao adicionar exame.");
  }
}

export async function updateExamination(
  petId: string,
  examId: string,
  examData: Partial<Omit<Examination, "id">>
): Promise<void> {
  const auth = getFirebaseAuth();
  const currentUser = auth.currentUser;
  if (!currentUser) throw new Error("Usuário não autenticado.");

  const batch = writeBatch(db);
  const petRef = doc(db, "pets", petId);

  try {
    const petSnap = await getDoc(petRef);
    if (!petSnap.exists()) throw new Error("Pet não encontrado.");

    const petData = petSnap.data() as Pet;
    const examinations = [...(petData.examinations || [])];
    const expenses = [...(petData.expenses || [])];

    const examIndex = examinations.findIndex((e) => e.id === examId);
    if (examIndex === -1) throw new Error("Exame não encontrado.");

    const auditInfo = getAuditInfo(currentUser, false);

    // Clean up undefined values from examData before merging
    const cleanedExamData = Object.fromEntries(Object.entries(examData).filter(([, val]) => val !== undefined));

    // Update examination
    examinations[examIndex] = {...examinations[examIndex], ...cleanedExamData, ...auditInfo};

    // Handle associated expense
    const expenseIndex = expenses.findIndex((e) => e.originatingRecordId === examId);
    const newCost = examData.cost;

    if (newCost !== undefined) {
      if (expenseIndex !== -1) { // Expense exists
        if (newCost > 0) { // Update cost
          expenses[expenseIndex].cost = newCost;
          expenses[expenseIndex].date = examData.date || expenses[expenseIndex].date;
          expenses[expenseIndex].item = examData.name || expenses[expenseIndex].item;
          expenses[expenseIndex] = {...expenses[expenseIndex], ...auditInfo};
        } else { // Remove expense if cost is 0 or less
          expenses.splice(expenseIndex, 1);
        }
      } else if (newCost > 0) { // No expense exists, but new cost is positive
        expenses.push({
          id: `${Date.now()}_exp`,
          item: examData.name!,
          cost: newCost,
          date: examData.date!,
          category: "Veterinário",
          originatingRecordId: examId,
          isRecurring: false,
          ...getAuditInfo(currentUser, true)
        });
      }
    }

    batch.update(petRef, {examinations, expenses});

    await batch.commit();
  } catch (error) {
    console.error("Erro ao atualizar exame:", error);
    throw new Error("Falha ao atualizar exame.");
  }
}


export async function deleteExamination(petId: string, examId: string): Promise<void> {
  const batch = writeBatch(db);
  const petRef = doc(db, "pets", petId);

  try {
    const petSnap = await getDoc(petRef);
    if (!petSnap.exists()) throw new Error("Pet não encontrado.");

    const petData = petSnap.data() as Pet;
    const examToDelete = petData.examinations.find((e) => e.id === examId);

    if (!examToDelete) throw new Error("Exame não encontrado.");

    // Remove the examination record
    batch.update(petRef, {
      examinations: arrayRemove(examToDelete),
    });

    // Find and remove the associated expense
    const expenseToDelete = petData.expenses.find((e) => e.originatingRecordId === examId);
    if (expenseToDelete) {
      batch.update(petRef, {
        expenses: arrayRemove(expenseToDelete),
      });
    }

    await batch.commit();
  } catch (error) {
    console.error("Erro ao excluir exame e/ou despesa associada:", error);
    throw new Error("Falha ao excluir exame.");
  }
}


export async function addWeightLog(petId: string, weightData: Omit<WeightLog, "createdAt" | "createdBy" | "createdByName">): Promise<void> {
  const auth = getFirebaseAuth();
  const currentUser = auth.currentUser;
  if (!currentUser) throw new Error("Usuário não autenticado.");

  const petRef = doc(db, "pets", petId);
  try {
    const petSnap = await getDoc(petRef);
    if (!petSnap.exists()) throw new Error("Pet não encontrado.");

    const petData = petSnap.data() as Pet;
    const auditInfo = getAuditInfo(currentUser, true);
    const newLogWithAudit = {...weightData, ...auditInfo};
    const newHistory = [...(petData.weightHistory || []), newLogWithAudit];
    // Sort by date to find the most recent record
    newHistory.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    // The latest weight is the first item after sorting
    const latestWeight = newHistory[0].weight;

    await updateDoc(petRef, {
      weightHistory: newHistory,
      weight: latestWeight, // Update the main weight field
    });
  } catch (error) {
    console.error("Erro ao adicionar registro de peso:", error);
    throw new Error("Falha ao adicionar registro de peso.");
  }
}

export async function updateWeightLog(petId: string, oldLog: WeightLog, newLog: Omit<WeightLog, "createdAt" | "createdBy" | "createdByName">): Promise<void> {
  const auth = getFirebaseAuth();
  const currentUser = auth.currentUser;
  if (!currentUser) throw new Error("Usuário não autenticado.");

  const petRef = doc(db, "pets", petId);
  try {
    const petSnap = await getDoc(petRef);
    if (!petSnap.exists()) throw new Error("Pet não encontrado.");

    const petData = petSnap.data() as Pet;
    const weightHistory = [...(petData.weightHistory || [])];

    const logIndex = weightHistory.findIndex((l) => l.date === oldLog.date && l.weight === oldLog.weight);

    const auditInfo = getAuditInfo(currentUser, false);

    if (logIndex !== -1) {
      weightHistory[logIndex] = {...oldLog, ...newLog, ...auditInfo};
    } else {
      // Fallback: If not found, just add the new log. This handles cases where old log is stale.
      weightHistory.push({...newLog, ...getAuditInfo(currentUser, true)} as WeightLog);
    }

    // Sort by date to find the most recent record
    weightHistory.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    const latestWeight = weightHistory[0]?.weight ?? petData.weight;

    await updateDoc(petRef, {
      weightHistory: weightHistory,
      weight: latestWeight,
    });
  } catch (error) {
    console.error("Erro ao atualizar registro de peso:", error);
    throw new Error("Falha ao atualizar registro de peso: " + (error instanceof Error ? error.message : ""));
  }
}


export async function deleteWeightLog(petId: string, weightLog: WeightLog): Promise<void> {
  const petRef = doc(db, "pets", petId);
  try {
    const petSnap = await getDoc(petRef);
    if (!petSnap.exists()) throw new Error("Pet não encontrado.");

    const petData = petSnap.data() as Pet;
    const newHistory = (petData.weightHistory || [])
      .filter((l) => !(l.date === weightLog.date && l.weight === weightLog.weight));

    newHistory.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    const latestWeight = newHistory.length > 0 ? newHistory[0].weight : 0;

    await updateDoc(petRef, {
      weightHistory: newHistory,
      weight: latestWeight,
    });
  } catch (error) {
    console.error("Erro ao excluir registro de peso:", error);
    throw new Error("Falha ao excluir registro de peso.");
  }
}


// == Care Locations (Global) ==

export async function getCareLocationsForUser(userId: string | undefined): Promise<CareLocation[]> {
  if (!userId) return [];
  const locationsRef = collection(db, "careLocations");
  const q = query(locationsRef, where("ownerId", "==", userId));
  try {
    const querySnapshot = await getDocs(q);
    const locations: CareLocation[] = [];
    querySnapshot.forEach((doc) => {
      locations.push({id: doc.id, ...doc.data()} as CareLocation);
    });
    return locations;
  } catch (error) {
    console.error("Erro ao buscar locais de cuidado:", error);
    return [];
  }
}

export async function addCareLocation(locationData: Omit<CareLocation, "id" | "ownerId">, userId: string): Promise<void> {
  const auth = getFirebaseAuth();
  const currentUser = auth.currentUser;
  if (!userId || !currentUser) {
    throw new Error("Usuário não autenticado para adicionar local.");
  }
  const auditInfo = getAuditInfo(currentUser, true);
  await addDoc(collection(db, "careLocations"), {
    ...locationData,
    ownerId: userId,
    ...auditInfo,
  });
}

export async function updateCareLocation(
  locationId: string,
  locationData: Partial<Omit<CareLocation, "id" | "ownerId">>
): Promise<void> {
  const auth = getFirebaseAuth();
  const currentUser = auth.currentUser;
  if (!currentUser) throw new Error("Usuário não autenticado.");

  const locationRef = doc(db, "careLocations", locationId);
  const auditInfo = getAuditInfo(currentUser, false);
  await updateDoc(locationRef, {...locationData, ...auditInfo});
}

export async function deleteCareLocation(locationId: string): Promise<void> {
  const locationRef = doc(db, "careLocations", locationId);
  await deleteDoc(locationRef);
}

// == User and Sharing Functions ==

// Busca usuários por uma lista de IDs.
export async function getUsersById(userIds: string[]): Promise<UserProfile[]> {
  if (!userIds || userIds.length === 0) {
    return [];
  }
  const usersRef = collection(db, "users");
  const q = query(usersRef, where("uid", "in", userIds));
  try {
    const querySnapshot = await getDocs(q);
    const users: UserProfile[] = [];
    querySnapshot.forEach((doc) => {
      users.push(doc.data() as UserProfile);
    });
    return users;
  } catch (error) {
    console.error("Erro ao buscar usuários por ID:", error);
    return [];
  }
}

    